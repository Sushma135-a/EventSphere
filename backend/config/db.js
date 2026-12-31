const { Pool } = require("pg");
require("dotenv").config();

const connectionString =
    `postgresql://${encodeURIComponent(process.env.DB_USER)}:` +
    `${encodeURIComponent(process.env.DB_PASSWORD)}@` +
    `${process.env.DB_HOST}:${process.env.DB_PORT}/` +
    `${process.env.DB_NAME}?sslmode=require`;

const pool = new Pool({
    connectionString,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.connect()
    .then(client => {
        console.log("Neon PostgreSQL Connected Successfully!");
        client.release();
    })
    .catch(err => {
        console.error("Database Connection Error:", err.message);
    });

module.exports = pool;