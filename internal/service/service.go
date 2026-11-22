package service

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"log/slog"
	"time"

	"connectrpc.com/connect/v2"
	"github.com/cedar-policy/cedar-go"
	"github.com/scalalang2/golang-fifo/sieve"
	"google.golang.org/protobuf/proto"

	fencev1 "github.com/binarymatt/fence/gen/fence/v1"
	"github.com/binarymatt/fence/gen/fence/v1/fencev1connect"
	"github.com/binarymatt/fence/internal/database"
	"github.com/binarymatt/fence/internal/translation"
)

var _ fencev1connect.FenceServiceHandler = (*Service)(nil)
var _ fencev1connect.FenceAdminServiceHandler = (*Service)(nil)

func New(ds database.DataStore, client fencev1connect.FenceServiceClient) *Service {
	cache := sieve.New[string, *fencev1.IsAllowedResponse](1e5, 30*time.Second)
	return &Service{ds: ds, cache: cache}
}

type Service struct {
	ds          database.DataStore
	proxyClient fencev1connect.FenceServiceClient
	cache       *sieve.Sieve[string, *fencev1.IsAllowedResponse]
}

func fenceToCedarUID(uid *fencev1.UID) cedar.EntityUID {
	return cedar.NewEntityUID(cedar.EntityType(uid.GetType()), cedar.String(uid.GetId()))
}
func (s *Service) addEntities(em cedar.EntityMap, entities []*fencev1.Entity) {
	for _, e := range entities {
		id := cedar.NewEntityUID(cedar.EntityType(e.Uid.Type), cedar.String(e.Uid.Id))

		parentRecords := make([]cedar.EntityUID, len(e.Parents))
		for i, uid := range e.Parents {
			parentRecords[i] = cedar.NewEntityUID(cedar.EntityType(uid.Type), cedar.String(uid.Id))
		}

		parents := cedar.NewEntityUIDSet(parentRecords...)
		ent := cedar.Entity{
			UID:        id,
			Parents:    parents,
			Attributes: translation.MapToRecord(e.Attributes),
			Tags:       translation.MapToRecord(e.Tags),
		}
		em[id] = ent
	}
}

func hashProto(msg proto.Message) (string, error) {
	opts := proto.MarshalOptions{
		Deterministic: true,
	}
	b, err := opts.Marshal(msg)
	if err != nil {
		return "", err
	}
	hash := sha256.Sum256(b)
	return hex.EncodeToString(hash[:]), nil
}

func (s *Service) IsAllowed(ctx context.Context, req *fencev1.IsAllowedRequest) (*fencev1.IsAllowedResponse, error) {
	if s.proxyClient != nil {
		key, err := hashProto(req)
		if err != nil {
			return nil, err
		}
		resp, ok := s.cache.Get(key)
		if ok {
			return resp, nil
		}
		return s.proxyClient.IsAllowed(ctx, req)
	}
	tenant := &fencev1.UID{
		Type: "Tenant",
		Id:   req.GetTenant(),
	}
	ps, err := s.ds.GetPolicySet(ctx, tenant)
	if err != nil {
		slog.Error("failed to get policy set", "eror", err)
		return nil, connect.NewError(connect.CodeInternal, "failed to get policy set")
	}
	em, err := s.ds.GetEntityMap(ctx, tenant)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, "failed to get entity map")
	}
	// Add additional passed in entities
	s.addEntities(em, req.GetEntities())

	principal := req.GetPrincipal()
	action := req.GetAction()
	resource := req.GetResource()

	cedarContext := translation.MapToRecord(req.GetContext())

	cedarReq := cedar.Request{
		Principal: fenceToCedarUID(principal),
		Action:    fenceToCedarUID(action),
		Resource:  fenceToCedarUID(resource),
		Context:   cedarContext,
	}
	decision, diag := cedar.Authorize(ps, em, cedarReq)
	slog.Debug("authorize call finished", "decision", decision, "diagnostics", diag, "request", req)
	resp := translation.TranslateAuthorizeResponse(decision, diag)
	return resp, nil
}
