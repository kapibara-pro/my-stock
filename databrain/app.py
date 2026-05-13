import os

from flask import Flask, Response, request
from dotenv import load_dotenv

from routes import register_routes
from analysis.routes import bp as analysis_bp
from scheduler import start_scheduler


def create_app() -> Flask:
    load_dotenv()
    app = Flask(__name__)
    register_routes(app)
    app.register_blueprint(analysis_bp)

    # --- CORS (开发友好) ---
    # 默认允许本地 Vite 开发服务器；可通过环境变量覆盖：
    # CORS_ALLOW_ORIGIN="http://localhost:5173" 或 "*"（不建议生产环境）
    allow_origin = os.getenv("CORS_ALLOW_ORIGIN", "http://localhost:5173").strip()
    allow_headers = os.getenv("CORS_ALLOW_HEADERS", "Content-Type, Authorization").strip()
    allow_methods = os.getenv("CORS_ALLOW_METHODS", "GET,POST,PUT,PATCH,DELETE,OPTIONS").strip()

    @app.before_request
    def _cors_preflight():
        # 处理预检请求（OPTIONS）
        if request.method == "OPTIONS":
            resp = Response(status=204)
            resp.headers["Access-Control-Allow-Origin"] = allow_origin
            resp.headers["Access-Control-Allow-Methods"] = allow_methods
            resp.headers["Access-Control-Allow-Headers"] = allow_headers
            resp.headers["Access-Control-Max-Age"] = "600"
            return resp
        return None

    @app.after_request
    def _cors_apply(resp):
        resp.headers["Access-Control-Allow-Origin"] = allow_origin
        resp.headers["Access-Control-Allow-Methods"] = allow_methods
        resp.headers["Access-Control-Allow-Headers"] = allow_headers
        # 避免缓存把不同 Origin 混在一起（即使当前固定 allow_origin 也安全）
        resp.headers.setdefault("Vary", "Origin")
        return resp

    return app


if __name__ == "__main__":
    app = create_app()
    start_scheduler()
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "0") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
