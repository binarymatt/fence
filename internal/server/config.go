package server

import (
	"github.com/knadh/koanf/parsers/yaml"
	"github.com/knadh/koanf/providers/env/v2"
	"github.com/knadh/koanf/providers/file"
	"github.com/knadh/koanf/v2"
)

var k = koanf.New(".")

type Config struct {
	ListenAddress string `koanf:"listen_address"`
	DBPath        string `koanf:"db_path"`
	DBType        string `koanf:"db_type"`
	LogLevel      string `koanf:"log_level"`
	ProxyAddress  string `koanf:"proxy_address"`
}

func LoadConfig(path string) (*Config, error) {
	if path != "" {
		if err := k.Load(file.Provider(path), yaml.Parser()); err != nil {
			return nil, err
		}
	}
	k.Load(env.Provider(".", env.Opt{}), nil)
	c := Config{
		ListenAddress: ":8081",
		DBPath:        "./fence.db",
		DBType:        "sql",
		LogLevel:      "info",
	}
	if err := k.UnmarshalWithConf("", &c, koanf.UnmarshalConf{Tag: "koanf"}); err != nil {
		return nil, err
	}
	return &c, nil
}
