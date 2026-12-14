package server

import (
	"context"
	"database/sql"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"connectrpc.com/connect/v2"
	"connectrpc.com/connect/v2/connecthttp"
	"connectrpc.com/otelconnect"
	"connectrpc.com/validate"
	"github.com/hashicorp/go-retryablehttp"
	"github.com/lmittmann/tint"
	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect/sqlitedialect"
	"github.com/uptrace/bun/driver/sqliteshim"
	"github.com/uptrace/bun/extra/bunotel"
	"go.opentelemetry.io/otel"
	"golang.org/x/sync/errgroup"

	"github.com/binarymatt/fence/gen/fence/v1/fencev1connect"
	"github.com/binarymatt/fence/internal/database"
	"github.com/binarymatt/fence/internal/migrations"
	"github.com/binarymatt/fence/internal/service"
)

func initializeLogging(cfg *Config) {
	level := slog.LevelInfo
	levelStr := strings.ToLower(cfg.LogLevel)
	switch levelStr {
	case "debug":
		level = slog.LevelDebug
	case "warn":
		level = slog.LevelWarn
	}
	logger := slog.New(tint.NewHandler(os.Stderr, &tint.Options{
		Level:      level,
		TimeFormat: time.Kitchen,
	}))
	slog.SetDefault(logger)
}
func setupOtel(ctx context.Context) (func(context.Context) error, error) {
	var shutdownFuncs []func(context.Context) error
	var err error
	shutdown := func(ctx context.Context) error {
		var err error
		for _, fn := range shutdownFuncs {
			err = errors.Join(err, fn(ctx))
		}
		shutdownFuncs = nil
		return err
	}
	handleErr := func(inErr error) {
		err = errors.Join(inErr, shutdown(ctx))
	}
	prop := newPropagator()
	otel.SetTextMapPropagator(prop)
	// Set up trace provider.
	tracerProvider, err := newTracerProvider(ctx)
	if err != nil {
		handleErr(err)
		return shutdown, err
	}
	shutdownFuncs = append(shutdownFuncs, tracerProvider.Shutdown)
	otel.SetTracerProvider(tracerProvider)

	// Set up meter provider.
	meterProvider, err := newMeterProvider(ctx)
	if err != nil {
		handleErr(err)
		return shutdown, err
	}
	shutdownFuncs = append(shutdownFuncs, meterProvider.Shutdown)
	otel.SetMeterProvider(meterProvider)

	return shutdown, err

}
func initDB(ctx context.Context, db *bun.DB) error {
	return migrations.Migrate(ctx, db)
}
func New(ctx context.Context, cfg *Config) (*server, error) {
	initializeLogging(cfg)
	var store database.DataStore
	if cfg.DBType == "sql" {

		sqlDB, err := sql.Open(sqliteshim.ShimName, cfg.DBPath)
		if err != nil {
			return nil, err
		}
		db := bun.NewDB(sqlDB, sqlitedialect.New()).WithQueryHook(bunotel.NewQueryHook(bunotel.WithDBName("fencedb")))
		if err := initDB(ctx, db); err != nil {
			return nil, err
		}
		store = database.NewSqlDatastore(db)
	}
	if store == nil {
		return nil, errors.New("no valid data store configuration found")
	}
	var client fencev1connect.FenceServiceClient
	if cfg.ProxyAddress != "" {
		retryable := retryablehttp.NewClient()
		connectClient := connect.NewClient(connecthttp.NewTransport(retryable.StandardClient(), cfg.ProxyAddress))
		client = fencev1connect.NewFenceServiceClient(connectClient)
	}
	svc := service.New(store, client)
	return &server{cfg: cfg, service: svc}, nil
}

type server struct {
	cfg     *Config
	service *service.Service
}

func loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		slog.Info("processing request", "method", r.Method, "uri", r.RequestURI)
		next.ServeHTTP(w, r)
	})
}
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, connect-protocol-version")
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}
		next.ServeHTTP(w, r)
	})
}
func NewLoggingInterceptor() connect.ServerInterceptor {
	return func(next connect.ServerFunc) connect.ServerFunc {
		return func(ctx context.Context, spec connect.Spec, stream connect.ServerStream) error {
			start := time.Now()

			// Execute the RPC
			err := next(ctx, spec, stream)

			// Gather metadata
			duration := time.Since(start)
			attrs := []slog.Attr{
				slog.String("procedure", spec.Procedure),
				slog.Duration("duration", duration),
			}

			// Optional: Log the request payload (be careful with sensitive data/PII)
			// attrs = append(attrs, slog.Any("request", req.Any()))

			if err != nil {
				attrs = append(attrs,
					slog.String("code", connect.CodeOf(err).String()),
					slog.String("error", err.Error()),
				)
				slog.LogAttrs(ctx, slog.LevelError, "RPC failed", attrs...)
			} else {
				slog.LogAttrs(ctx, slog.LevelInfo, "RPC completed", attrs...)
			}

			return err
		}
	}
}
func (a *server) Run(ctx context.Context) error {
	eg, ctx := errgroup.WithContext(ctx)
	mux := http.NewServeMux()
	shutdown, err := setupOtel(ctx)
	if err != nil {
		return err
	}

	otelInterceptor, err := otelconnect.NewServerInterceptor(otelconnect.WithTrustRemote())
	if err != nil {
		return err
	}
	validationInterceptor := validate.NewServerInterceptor()
	server := connect.NewServer(otelInterceptor, validationInterceptor, NewLoggingInterceptor())
	fencev1connect.RegisterFenceServiceHandler(server, a.service)
	if a.cfg.ProxyAddress == "" {
		fencev1connect.RegisterFenceAdminServiceHandler(server, a.service)
	}
	connecthttp.Mount(mux, server)

	mux.HandleFunc("/health", func(w http.ResponseWriter, _ *http.Request) {
		slog.Debug("health check")
		w.Write([]byte("ok"))
	})
	p := new(http.Protocols)
	p.SetHTTP1(true)
	// For gRPC clients, it's convenient to support HTTP/2 without TLS.
	p.SetUnencryptedHTTP2(true)
	s := http.Server{
		Addr:      a.cfg.ListenAddress,
		Handler:   loggingMiddleware(corsMiddleware(mux)),
		Protocols: p,
	}
	eg.Go(func() error {
		slog.Info("starting server listen goroutine", "address", a.cfg.ListenAddress)
		return s.ListenAndServe()
	})
	eg.Go(func() error {
		// Graceful shutdown
		<-ctx.Done()
		cx, done := context.WithTimeout(context.Background(), 5*time.Second)
		defer done()
		_ = shutdown(cx)
		return s.Shutdown(cx)
	})
	return eg.Wait()
}
