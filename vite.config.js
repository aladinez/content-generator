import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";

// Middleware plugin to save files locally
function fileSavePlugin() {
  return {
    name: "file-save-middleware",
    configureServer(server) {
      // ── Save translation CSV files ──
      server.middlewares.use("/api/save-translation", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }

        let body = "";
        for await (const chunk of req) {
          body += chunk;
        }

        try {
          const { folder = "translations", fileName, content } = JSON.parse(body);

          const outputDir = path.resolve(process.cwd(), folder);
          if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
          }

          const filePath = path.join(outputDir, fileName);
          fs.writeFileSync(filePath, content, "utf-8");

          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({
            success: true,
            file: filePath,
            size: content.length,
          }));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message }));
        }
      });

      // ── Save generated content files ──
      server.middlewares.use("/api/save-files", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }

        let body = "";
        for await (const chunk of req) {
          body += chunk;
        }

        try {
          const { prefix, items, folder = "generated" } = JSON.parse(body);
          
          // Create output folder if it doesn't exist
          const outputDir = path.resolve(process.cwd(), folder);
          if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
          }

          const baseName = prefix;

          // Save JSON (overwrites with all accumulated items)
          const jsonPath = path.join(outputDir, `${baseName}.json`);
          fs.writeFileSync(jsonPath, JSON.stringify(items, null, 2), "utf-8");

          // Generate and save SQL
          const sqlRows = items.map(item => {
            const c = (item.content || "").replace(/'/g, "''");
            return `  ('${c}', '${item.content_type}', '${item.category}', '${item.language}', ${item.is_premium})`;
          });
          const sql = `INSERT INTO love_content (content, content_type, category, language, is_premium)\nVALUES\n${sqlRows.join(",\n")};`;
          const sqlPath = path.join(outputDir, `${baseName}.sql`);
          fs.writeFileSync(sqlPath, sql, "utf-8");

          // Generate and save CSV
          const csvHeader = "content,content_type,category,language,is_premium";
          const csvRows = items.map(item => {
            // Escape content for CSV: wrap in quotes, escape internal quotes
            const escapedContent = `"${(item.content || "").replace(/"/g, '""')}"`;
            return `${escapedContent},${item.content_type},${item.category},${item.language},${item.is_premium}`;
          });
          const csv = [csvHeader, ...csvRows].join("\n");
          const csvPath = path.join(outputDir, `${baseName}.csv`);
          fs.writeFileSync(csvPath, csv, "utf-8");

          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ 
            success: true, 
            files: [jsonPath, sqlPath, csvPath],
            count: items.length 
          }));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), fileSavePlugin()],
  server: {
    proxy: {
      "/nvidia-api": {
        target: "https://integrate.api.nvidia.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nvidia-api/, "/v1"),
        timeout: 120000,       // 2 min — wait for large batch responses
        proxyTimeout: 120000,  // 2 min — upstream response timeout
        configure: (proxy) => {
          proxy.on("error", (err, _req, res) => {
            console.warn("[proxy] error:", err.code || err.message);
            if (!res.headersSent) {
              res.writeHead(504, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: { message: `Proxy timeout/error: ${err.code || err.message}` } }));
            }
          });
        },
      },
    },
  },
});
