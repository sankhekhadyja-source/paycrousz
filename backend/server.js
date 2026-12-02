
const http = require("http");
const { db } = require("./database");

const host = process.env.API_HOST || "127.0.0.1";
const port = Number(process.env.PORT || process.env.API_PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("API_PORT doit être un port valide.");
}

function sendJson(response, statusCode, data) {
    response.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
    });
    response.end(JSON.stringify(data));
}

const server = http.createServer(async (request, response) => {
    const pathname = new URL(request.url || "/", "http://localhost").pathname;

    if (pathname !== "/api/health") {
        sendJson(response, 404, { error: "Route introuvable" });
        return;
    }

    if (request.method !== "GET") {
        response.setHeader("Allow", "GET");
        sendJson(response, 405, { error: "Méthode non autorisée" });
        return;
    }

    try {
        await db.query("SELECT 1");
        sendJson(response, 200, { status: "ok", database: "connected" });
    } catch (error) {
        console.error("Échec du contrôle MySQL :", error.message);
        sendJson(response, 503, { status: "error", database: "disconnected" });
    }
});

server.on("error", error => {
    console.error("Impossible de démarrer l'API :", error.message);
    process.exitCode = 1;
});

server.listen(port, host, () => {
    console.log(`API disponible sur http://${host}:${port}`);
});

function shutdown() {
    server.close(async () => {
        try {
            await db.end();
        } catch (error) {
            console.error("Erreur lors de la fermeture de MySQL :", error.message);
            process.exitCode = 1;
        }
    });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
