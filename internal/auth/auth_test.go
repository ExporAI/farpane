package auth

import "testing"

func TestSessionAndPassword(t *testing.T) {
	s := NewService("admin-password-123", "api-key")
	token := s.MakeSession("admin")
	user, ok := s.ParseSession(token)
	if !ok || user != "admin" {
		t.Fatalf("session roundtrip failed: %q %v", user, ok)
	}
	if _, ok := s.ParseSession(token + "x"); ok {
		t.Fatal("tampered session accepted")
	}
	hash, err := HashPassword("correct horse battery")
	if err != nil {
		t.Fatal(err)
	}
	if !VerifyPassword("correct horse battery", hash) {
		t.Fatal("password verify failed")
	}
	if VerifyPassword("wrong", hash) {
		t.Fatal("wrong password accepted")
	}
}
