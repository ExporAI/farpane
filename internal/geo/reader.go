package geo

import (
	"bufio"
	"net"
)

func bufReader(conn net.Conn) *bufio.Reader {
	return bufio.NewReader(conn)
}
