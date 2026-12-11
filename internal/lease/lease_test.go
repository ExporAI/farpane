package lease

import "testing"

func TestLeaseLifecycle(t *testing.T) {
	m := NewManager()
	if got := m.State("p1").Controller; got != Idle {
		t.Fatalf("initial controller = %s, want idle", got)
	}
	m.AutomationSeen("p1")
	if got := m.State("p1").Controller; got != Automation {
		t.Fatalf("after automation = %s, want automation", got)
	}
	dropped := false
	m.OnHumanAcquire = func(string) { dropped = true }
	m.Acquire("p1", "alice")
	if !dropped {
		t.Fatal("human acquire should drop automation connections")
	}
	if got := m.HumanLease("p1"); got != "alice" {
		t.Fatalf("lease holder = %q, want alice", got)
	}
	m.Release("p1", "bob", false)
	if got := m.HumanLease("p1"); got != "alice" {
		t.Fatal("non-holder release must not drop lease")
	}
	m.Release("p1", "alice", false)
	if got := m.HumanLease("p1"); got != "" {
		t.Fatal("holder release should drop lease")
	}
}
