CREATE DATABASE IF NOT EXISTS sexto CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE sexto;

CREATE TABLE IF NOT EXISTS clientes (
    id        INT(11)      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre    VARCHAR(100) NOT NULL,
    apellido  VARCHAR(100) NOT NULL,
    correo    VARCHAR(100) NULL,
    telefono  VARCHAR(20)  NULL
);

CREATE TABLE IF NOT EXISTS usuarios (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    usuario            VARCHAR(50)  NOT NULL UNIQUE,
    nombre             VARCHAR(100) NOT NULL,
    password_hash      VARCHAR(255) NOT NULL,
    intentos_fallidos  INT          NOT NULL DEFAULT 0,
    bloqueado_hasta    DATETIME     NULL,
    ultimo_acceso      DATETIME     NULL,
    creado_en          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO usuarios (usuario, nombre, password_hash)
VALUES ('admin', 'Administrador', '$2y$12$axUmWKGbKd/BQOROfw69ze.IvxgGmp84FcT2NN5X.QfBH3mc/LqvC');

INSERT INTO clientes (nombre, apellido, correo, telefono)
SELECT * FROM (SELECT 'María', 'López', 'maria.lopez@gmail.com', '0987654321') t
WHERE NOT EXISTS (SELECT 1 FROM clientes WHERE correo = 'maria.lopez@gmail.com');
