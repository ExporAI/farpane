// Package webui embeds the built management console
// (apps/web, Vite + React + shadcn/ui) into the agent binary.
package webui

import (
	"embed"
	"io/fs"
	"net/http"
)

//go:embed all:dist
var dist embed.FS

// Handler serves the console SPA and its static assets.
func Handler() (http.Handler, error) {
	root, err := fs.Sub(dist, "dist")
	if err != nil {
		return nil, err
	}
	return http.FileServer(http.FS(root)), nil
}
