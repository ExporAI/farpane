package geo

import (
	"net/http"
	"testing"
)

func TestParseEdmonton(t *testing.T) {
	d := &Detector{}
	headers := http.Header{}
	headers.Set("x-client-ip", "68.148.155.7")
	headers.Set("x-client-asn", "6327")
	headers.Set("x-client-geo", "NA,CA,Alberta,Edmonton,-113.49,53.55,T5J,AB")
	result := d.parse(headers, false)
	if result.IP != "68.148.155.7" || result.Country != "CA" || result.City != "Edmonton" {
		t.Fatalf("unexpected result: %+v", result)
	}
	if result.Timezone != "America/Edmonton" {
		t.Fatalf("timezone = %q, want America/Edmonton", result.Timezone)
	}
	if result.Language != "en-CA" {
		t.Fatalf("language = %q, want en-CA", result.Language)
	}
}

func TestParseFallback(t *testing.T) {
	d := &Detector{}
	result := d.parse(http.Header{}, true)
	if result.Language == "" || !result.ViaProxy {
		t.Fatalf("unexpected fallback: %+v", result)
	}
}
