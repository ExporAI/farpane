FROM golang:1.25-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd ./cmd
COPY internal ./internal
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /farpane ./cmd/farpane

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
COPY --from=build /farpane /usr/local/bin/farpane
EXPOSE 8080
ENTRYPOINT ["farpane", "serve"]
