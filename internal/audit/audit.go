// Package audit writes append-only JSON-lines audit entries.
package audit

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Log is an append-only audit log file.
type Log struct {
	mu   sync.Mutex
	path string
}

// Open creates the audit log in dir.
func Open(dir string) *Log {
	return &Log{path: filepath.Join(dir, "audit.log")}
}

// Record appends one entry. Failures are swallowed: auditing must
// never break the operation it describes.
func (l *Log) Record(actor, action string, detail map[string]any) {
	entry := map[string]any{
		"at":     time.Now().UTC().Format(time.RFC3339),
		"actor":  actor,
		"action": action,
	}
	for k, v := range detail {
		entry[k] = v
	}
	data, err := json.Marshal(entry)
	if err != nil {
		return
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	f, err := os.OpenFile(l.path, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return
	}
	defer f.Close()
	_, _ = f.Write(append(data, '\n'))
}

// Recent returns the last n entries, newest first.
func (l *Log) Recent(n int) []map[string]any {
	data, err := os.ReadFile(l.path)
	if err != nil {
		return nil
	}
	lines := []map[string]any{}
	start := 0
	for i, b := range data {
		if b != '\n' {
			continue
		}
		var entry map[string]any
		if json.Unmarshal(data[start:i], &entry) == nil {
			lines = append(lines, entry)
		}
		start = i + 1
	}
	if len(lines) > n {
		lines = lines[len(lines)-n:]
	}
	for i, j := 0, len(lines)-1; i < j; i, j = i+1, j-1 {
		lines[i], lines[j] = lines[j], lines[i]
	}
	return lines
}
