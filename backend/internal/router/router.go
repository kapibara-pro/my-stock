package router

import (
	"istock/internal/config"
	"istock/internal/handler"

	"github.com/gin-gonic/gin"
)

func New(cfg config.Config) *gin.Engine {
	_ = cfg
	engine := gin.New()
	engine.Use(gin.Recovery(), gin.Logger())

	engine.GET("/health", handler.Health)

	return engine
}
