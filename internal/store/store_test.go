package store

import "testing"

func TestStoreRoundtrip(t *testing.T) {
	dir := t.TempDir()
	s, err := Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.AddProfile(&Profile{ID: "abc", Name: "default"}); err != nil {
		t.Fatal(err)
	}
	reopened, err := Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	if reopened.ProfileByIDOrName("default") == nil {
		t.Fatal("profile not persisted")
	}
	if err := reopened.RemoveProfile("abc"); err != nil {
		t.Fatal(err)
	}
	if reopened.ProfileByIDOrName("abc") != nil {
		t.Fatal("profile not removed")
	}
}
