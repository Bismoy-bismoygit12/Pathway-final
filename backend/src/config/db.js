import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const connectionUri = process.env.MYSQL_URL || process.env.DATABASE_URL;
const useSsl = String(process.env.DB_SSL || "").toLowerCase() === "true";

const sslConfig = useSsl
    ? {
          rejectUnauthorized:
              String(process.env.DB_SSL_REJECT_UNAUTHORIZED ?? "true").toLowerCase() !== "false"
      }
    : undefined;

const pool = connectionUri
    ? mysql.createPool({
          uri: connectionUri,
          waitForConnections: true,
          connectionLimit: Number(process.env.DB_POOL_LIMIT) || 10,
          queueLimit: 0,
          charset: "utf8mb4",
          enableKeepAlive: true,
          keepAliveInitialDelay: 10000,
          connectTimeout: 20000,
          ssl: sslConfig
      })
    : mysql.createPool({
          host: process.env.DB_HOST || process.env.MYSQLHOST || "localhost",
          port: Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306,
          user: process.env.DB_USER || process.env.MYSQLUSER || "root",
          password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? "",
          database: process.env.DB_NAME || process.env.MYSQLDATABASE || "pathway_healthcare",
          waitForConnections: true,
          connectionLimit: Number(process.env.DB_POOL_LIMIT) || 10,
          queueLimit: 0,
          charset: "utf8mb4",
          enableKeepAlive: true,
          keepAliveInitialDelay: 10000,
          connectTimeout: 20000,
          ssl: sslConfig
      });

// Without this listener a dropped idle connection can emit an unhandled 'error' and kill the process.
pool.on?.("connection", (connection) => {
    connection.on?.("error", (err) => {
        console.error("MySQL connection error:", err.code || err.message);
    });
});

export default pool;
