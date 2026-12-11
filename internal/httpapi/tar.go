package httpapi

import (
	"archive/tar"
	"bytes"
	"io"
)

func tarEntries(data []byte) map[string][]byte {
	entries := map[string][]byte{}
	reader := tar.NewReader(bytes.NewReader(data))
	for {
		header, err := reader.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			break
		}
		content, _ := io.ReadAll(reader)
		entries[header.Name] = content
	}
	return entries
}

func firstTarEntry(data []byte) []byte {
	for _, content := range tarEntries(data) {
		return content
	}
	return nil
}
