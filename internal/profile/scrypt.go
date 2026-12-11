package profile

import "golang.org/x/crypto/scrypt"

func scryptKey(password string, salt []byte) ([]byte, error) {
	return scrypt.Key([]byte(password), salt, 16384, 8, 1, 32)
}
