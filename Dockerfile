FROM golang:1.27.3-alpine AS builder
WORKDIR /src
COPY . .
RUN apk add --no-cache musl-dev build-base git
RUN go mod download
RUN CGO_ENABLED=1 CC=gcc GOOS=linux go build -o fence -a -ldflags '-linkmode external -extldflags "-static"' cmd/fence/main.go
 
# FROM alpine with no code
FROM golang:1.27.3-alpine
COPY --from=builder /src/fence ./fence
EXPOSE 8081
EXPOSE 9464
CMD ["./fence"]
