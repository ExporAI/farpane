// Package auth implements console sessions, API-key auth, roles,
// and password hashing.
package auth

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"golang.org/x/crypto/scrypt"
)

// Identity is an authenticated caller.
type Identity struct {
	Username string
	Role     string // admin, operator, viewer
	Profiles []string
}

// CanOperate reports whether the identity may mutate profiles.
func (id Identity) CanOperate() bool {
	return id.Role == "admin" || id.Role == "operator"
}

// CanAccess reports whether the identity may see a profile.
func (id Identity) CanAccess(profileID string) bool {
	if id.Role == "admin" {
		return true
	}
	for _, p := range id.Profiles {
		if p == "*" || p == profileID {
			return true
		}
	}
	return false
}

// Service issues and verifies sessions.
type Service struct {
	secret string
	APIKey string
}

// NewService creates an auth service. The session secret derives
// from the admin password and API key, so rotating either
// invalidates all sessions.
func NewService(adminPassword, apiKey string) *Service {
	return &Service{secret: adminPassword + "\x00" + apiKey, APIKey: apiKey}
}

type sessionPayload struct {
	Username string `json:"u"`
	Expires  int64  `json:"exp"`
}

// MakeSession creates a signed, expiring session token.
func (s *Service) MakeSession(username string) string {
	payload, _ := json.Marshal(sessionPayload{
		Username: username,
		Expires:  time.Now().Add(7 * 24 * time.Hour).UnixMilli(),
	})
	encoded := base64.RawURLEncoding.EncodeToString(payload)
	return encoded + "." + s.sign(encoded)
}

func (s *Service) sign(payload string) string {
	mac := hmac.New(sha256.New, []byte(s.secret))
	mac.Write([]byte(payload))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

// ParseSession verifies a token and returns the username.
func (s *Service) ParseSession(token string) (string, bool) {
	parts := strings.Split(token, ".")
	if len(parts) != 2 || subtle.ConstantTimeCompare(
		[]byte(parts[1]), []byte(s.sign(parts[0]))) != 1 {
		return "", false
	}
	raw, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return "", false
	}
	var payload sessionPayload
	if json.Unmarshal(raw, &payload) != nil ||
		payload.Expires < time.Now().UnixMilli() {
		return "", false
	}
	return payload.Username, true
}

// APIKeyIdentity returns the admin identity for a valid API key
// presented as Bearer token or ?key= (for CDP websocket URLs).
func (s *Service) APIKeyIdentity(r *http.Request) (Identity, bool) {
	candidate := ""
	if auth := r.Header.Get("Authorization"); strings.HasPrefix(auth, "Bearer ") {
		candidate = strings.TrimPrefix(auth, "Bearer ")
	} else {
		candidate = r.URL.Query().Get("key")
	}
	if candidate != "" && subtle.ConstantTimeCompare(
		[]byte(candidate), []byte(s.APIKey)) == 1 {
		return Identity{Username: "api", Role: "admin", Profiles: []string{"*"}}, true
	}
	return Identity{}, false
}

// HashPassword hashes a password with scrypt (salt:hash hex).
func HashPassword(password string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	key, err := scrypt.Key([]byte(password), salt, 32768, 8, 1, 64)
	if err != nil {
		return "", err
	}
	return hex.EncodeToString(salt) + ":" + hex.EncodeToString(key), nil
}

// VerifyPassword checks a password against a stored hash.
func VerifyPassword(password, stored string) bool {
	parts := strings.Split(stored, ":")
	if len(parts) != 2 {
		return false
	}
	salt, err1 := hex.DecodeString(parts[0])
	expected, err2 := hex.DecodeString(parts[1])
	if err1 != nil || err2 != nil {
		return false
	}
	key, err := scrypt.Key([]byte(password), salt, 32768, 8, 1, 64)
	return err == nil && subtle.ConstantTimeCompare(key, expected) == 1
}

// RandomToken returns a URL-safe random token.
func RandomToken(bytes int) string {
	buf := make([]byte, bytes)
	_, _ = rand.Read(buf)
	return base64.RawURLEncoding.EncodeToString(buf)
}

// RandomID returns a short hex identifier.
func RandomID() string {
	buf := make([]byte, 4)
	_, _ = rand.Read(buf)
	return hex.EncodeToString(buf)
}
