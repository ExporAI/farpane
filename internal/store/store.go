// Package store persists the profile and user registry.
//
// The registry is a JSON document written atomically (temp file +
// rename, mode 0600). The Store interface is the boundary where a
// SQLite/Postgres implementation can replace it without touching
// services.
package store

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"
)

// Profile is one persistent fingerprint browser identity.
type Profile struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Seed        int64    `json:"seed"`
	Timezone    string   `json:"timezone"`
	Language    string   `json:"lang"`
	Proxy       string   `json:"proxy,omitempty"`
	Tags        []string `json:"tags,omitempty"`
	StartURL    string   `json:"startUrl,omitempty"`
	Extensions  []string `json:"extensions,omitempty"`
	VNCPassword string   `json:"vncPassword"`
	CreatedAt   string   `json:"createdAt"`
}

// User is a console account. Role is admin, operator, or viewer.
type User struct {
	Username     string   `json:"username"`
	Role         string   `json:"role"`
	PasswordHash string   `json:"passwordHash"`
	Profiles     []string `json:"profiles"`
}

type registry struct {
	Profiles []*Profile `json:"profiles"`
}

// Store is a concurrency-safe registry backed by files in a directory.
type Store struct {
	mu       sync.Mutex
	dir      string
	profiles []*Profile
	users    []*User
}

// Open loads (or initializes) the registry in dir.
func Open(dir string) (*Store, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, fmt.Errorf("create data dir: %w", err)
	}
	s := &Store{dir: dir}
	var reg registry
	if err := readJSON(filepath.Join(dir, "registry.json"), &reg); err != nil {
		return nil, err
	}
	s.profiles = reg.Profiles
	if err := readJSON(filepath.Join(dir, "users.json"), &s.users); err != nil {
		return nil, err
	}
	return s, nil
}

func readJSON(path string, out any) error {
	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("read %s: %w", path, err)
	}
	if err := json.Unmarshal(data, out); err != nil {
		return fmt.Errorf("parse %s: %w", path, err)
	}
	return nil
}

func writeJSONAtomic(path string, value any) error {
	data, err := json.MarshalIndent(value, "", "  ")
	if err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return fmt.Errorf("write %s: %w", tmp, err)
	}
	return os.Rename(tmp, path)
}

// Profiles returns a snapshot of all profiles.
func (s *Store) Profiles() []*Profile {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]*Profile(nil), s.profiles...)
}

// ProfileByIDOrName finds a profile by id or exact name.
func (s *Store) ProfileByIDOrName(key string) *Profile {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, p := range s.profiles {
		if p.ID == key || p.Name == key {
			return p
		}
	}
	return nil
}

// AddProfile appends and persists a profile.
func (s *Store) AddProfile(p *Profile) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.profiles = append(s.profiles, p)
	return s.saveProfilesLocked()
}

// RemoveProfile deletes a profile from the registry.
func (s *Store) RemoveProfile(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	kept := s.profiles[:0]
	for _, p := range s.profiles {
		if p.ID != id {
			kept = append(kept, p)
		}
	}
	s.profiles = kept
	return s.saveProfilesLocked()
}

// SaveProfiles persists the current profile list after mutation.
func (s *Store) SaveProfiles() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.saveProfilesLocked()
}

func (s *Store) saveProfilesLocked() error {
	return writeJSONAtomic(filepath.Join(s.dir, "registry.json"),
		registry{Profiles: s.profiles})
}

// Users returns all console users.
func (s *Store) Users() []*User {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]*User(nil), s.users...)
}

// UserByName finds a user by username.
func (s *Store) UserByName(name string) *User {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, u := range s.users {
		if u.Username == name {
			return u
		}
	}
	return nil
}

// SaveUsers replaces and persists the user list.
func (s *Store) SaveUsers(users []*User) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.users = users
	return writeJSONAtomic(filepath.Join(s.dir, "users.json"), users)
}
