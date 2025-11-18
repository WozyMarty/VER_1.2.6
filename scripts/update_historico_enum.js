import mysql from "mysql2";
import dotenv from "dotenv";

dotenv.config();

const conn = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "estoque_db"
});

conn.connect((err) => {
  if (err) {
    console.error("Erro ao conectar ao banco:", err);
    process.exit(1);
  }

  const sql = `ALTER TABLE historico MODIFY COLUMN tipo ENUM('Cadastro','Baixa','Editado','Ajuste de Quantidade','Atualização de Dados') NOT NULL`;

  conn.query(sql, (err, results) => {
    if (err) {
      console.error("Erro ao atualizar enum:", err);
      conn.end();
      process.exit(1);
    }

    console.log("✅ Coluna 'tipo' atualizada com sucesso!");
    console.log("Novos valores permitidos: Cadastro, Baixa, Editado, Ajuste de Quantidade, Atualização de Dados");
    conn.end();
    process.exit(0);
  });
});
