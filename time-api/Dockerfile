FROM golang:1.24 AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -o /time-api .

FROM debian:bookworm-slim

COPY --from=build /time-api /usr/local/bin/time-api
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/time-api"]
