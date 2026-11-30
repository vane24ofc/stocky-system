-- Creación de la base de datos
CREATE DATABASE IF NOT EXISTS stocky_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE stocky_db;

CREATE TABLE IF NOT EXISTS rol (
    id_rol INT AUTO_INCREMENT PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(150)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS permiso ( 
    id_permiso INT AUTO_INCREMENT PRIMARY KEY,
    modulo VARCHAR(50) NOT NULL,
    accion VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rol_permiso (
    id_rol INT,
    id_permiso INT,
    PRIMARY KEY (id_rol, id_permiso),
    CONSTRAINT fk_rol_permiso_rol FOREIGN KEY (id_rol) REFERENCES rol(id_rol) ON DELETE CASCADE,
    CONSTRAINT fk_rol_permiso_permiso FOREIGN KEY (id_permiso) REFERENCES permiso(id_permiso) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(100) NOT NULL UNIQUE,
    telefono VARCHAR(20),
    clave_hash VARCHAR(255) NOT NULL,
    estado BOOLEAN DEFAULT TRUE,
    id_rol INT NOT NULL,
    CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS token_recuperacion (
    id_token INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(255) NOT NULL,
    expira_en DATETIME NOT NULL,
    usando BOOLEAN DEFAULT FALSE,
    id_usuario INT NOT NULL,
    CONSTRAINT fk_token_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auditoria (
    id_auditoria INT AUTO_INCREMENT PRIMARY KEY,
    accion VARCHAR(100) NOT NULL,
    fecha_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip VARCHAR(45),
    id_usuario INT NOT NULL,
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;


CREATE TABLE IF NOT EXISTS proveedor (
    id_proveedor INT AUTO_INCREMENT PRIMARY KEY,
    nombre_empresa VARCHAR(100) NOT NULL,
    telefono VARCHAR(20)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categoria (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre_categoria VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(150)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS producto (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    codigo_barras VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    costo DECIMAL(10, 2) NOT NULL CHECK (costo >= 0),
    precio_venta DECIMAL(10, 2) NOT NULL CHECK (precio_venta >= 0),
    stock_actual INT NOT NULL DEFAULT 0 CHECK (stock_actual >= 0),
    stock_minimo INT NOT NULL DEFAULT 5 CHECK (stock_minimo >= 0),
    id_categoria INT NOT NULL,
    id_proveedor INT,
    CONSTRAINT fk_producto_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria),
    CONSTRAINT fk_producto_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS historial_stock (
    id_historial INT AUTO_INCREMENT PRIMARY KEY,
    tipo_movimiento VARCHAR(50) NOT NULL, -- Entrada, Salida, Ajuste
    cantidad INT NOT NULL,
    fecha_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
    id_producto INT NOT NULL,
    CONSTRAINT fk_historial_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto) ON DELETE CASCADE
) ENGINE=InnoDB;



CREATE TABLE IF NOT EXISTS tipo_documento (
    id_tipo_doc INT AUTO_INCREMENT PRIMARY KEY,
    sigla VARCHAR(10) NOT NULL UNIQUE, -- CC, NIT, CE, etc.
    nombre_tipo VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cliente (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    numero_documento VARCHAR(30) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    telefono VARCHAR(20),
    correo VARCHAR(100),
    estado BOOLEAN DEFAULT TRUE,
    id_tipo_doc INT NOT NULL,
    CONSTRAINT fk_cliente_tipo_doc FOREIGN KEY (id_tipo_doc) REFERENCES tipo_documento(id_tipo_doc)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS direccion (
    id_direccion INT AUTO_INCREMENT PRIMARY KEY,
    ciudad VARCHAR(50) NOT NULL,
    barrio VARCHAR(50),
    detalles VARCHAR(150),
    id_cliente INT NOT NULL,
    CONSTRAINT fk_direccion_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente) ON DELETE CASCADE
) ENGINE=InnoDB;


CREATE TABLE IF NOT EXISTS venta (
    id_venta INT AUTO_INCREMENT PRIMARY KEY,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(12, 2) NOT NULL CHECK (total >= 0),
    metodo_pago VARCHAR(50) NOT NULL, -- Efectivo, Tarjeta, Transferencia
    estado VARCHAR(30) DEFAULT 'Completada', -- Completada, Anulada
    id_cliente INT NOT NULL,
    id_usuario INT NOT NULL,
    CONSTRAINT fk_venta_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
    CONSTRAINT fk_venta_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_venta (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    cantidad INT NOT NULL CHECK (cantidad > 0),
    precio_unitario DECIMAL(10, 2) NOT NULL CHECK (precio_unitario >= 0),
    subtotal DECIMAL(12, 2) NOT NULL CHECK (subtotal >= 0),
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    CONSTRAINT fk_detalle_venta FOREIGN KEY (id_venta) REFERENCES venta(id_venta) ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS factura (
    id_factura INT AUTO_INCREMENT PRIMARY KEY,
    numero VARCHAR(50) NOT NULL UNIQUE,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(12, 2) NOT NULL,
    id_venta INT NOT NULL UNIQUE,
    CONSTRAINT fk_factura_venta FOREIGN KEY (id_venta) REFERENCES venta(id_venta) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS alerta_inventario (
    id_alerta INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL, -- Stock Bajo, Agotado
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    mensaje VARCHAR(255) NOT NULL,
    estado VARCHAR(30) DEFAULT 'Activa', -- Activa, Atendida
    id_producto INT NOT NULL,
    id_usuario INT,
    CONSTRAINT fk_alerta_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto) ON DELETE CASCADE,
    CONSTRAINT fk_alerta_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;



CREATE TABLE IF NOT EXISTS reporte (
    id_reporte INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL, -- Ventas, Inventario, Productos Mayor Rotación
    fecha_generacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    formato VARCHAR(20) NOT NULL, -- PDF, Excel
    id_usuario INT NOT NULL,
    CONSTRAINT fk_reporte_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;



INSERT INTO rol (nombre_rol, descripcion) VALUES
('Administrador', 'Control total del sistema, configuración, usuarios y reportes'),
('Vendedor', 'Registro de ventas, facturación y consulta de productos/clientes'),
('Bodeguero', 'Gestión de inventario, recepción de mercancía y ajustes de stock'),
('Cajero', 'Cobro en punto de venta y emisión de comprobantes'),
('Supervisor', 'Monitoreo de ventas, aprobación de descuentos y alertas'),
('Auditor', 'Consulta de historial de movimientos y registros de auditoría'),
('Gerente', 'Acceso a dashboard gerencial, indicadores y balances financieros'),
('Auxiliar de Compras', 'Gestión de proveedores y reposición de mercancía'),
('Soporte Técnico', 'Mantenimiento de cuentas, roles y recuperación de accesos'),
('Invitado', 'Acceso restringido solo a lectura de catálogo');


INSERT INTO permiso (modulo, accion) VALUES
('Usuarios', 'Crear'),
('Usuarios', 'Editar'),
('Inventario', 'Crear'),
('Inventario', 'Editar'),
('Inventario', 'Eliminar'),
('Clientes', 'Registrar'),
('Ventas', 'Registrar'),
('Ventas', 'Anular'),
('Alertas', 'Atender'),
('Reportes', 'Exportar');


INSERT INTO rol_permiso (id_rol, id_permiso) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5),
(2, 6), (2, 7),
(3, 3), (3, 4),
(5, 8);


INSERT INTO usuario (nombre, correo, telefono, clave_hash, estado, id_rol) VALUES
('Karol Vanessa Nuñez', 'karol.admin@stocky.com', '3001112233', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2a', 1, 1),
('Geraldine Sierra Parra', 'geraldine.sup@stocky.com', '3012223344', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2b', 1, 5),
('Yireth Valentina Cambero', 'yireth.ger@stocky.com', '3023334455', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2c', 1, 7),
('Johan Darley Rodriguez', 'johan.vend@stocky.com', '3104445566', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2d', 1, 2),
('Daniel Santiago Gutierrez', 'daniel.bod@stocky.com', '3115556677', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2e', 1, 3),
('Laura Camila Gómez', 'laura.caj@stocky.com', '3126667788', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2f', 1, 4),
('Andrés Felipe Martínez', 'andres.vend@stocky.com', '3137778899', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2g', 1, 2),
('Sofía Torres Rojas', 'sofia.comp@stocky.com', '3148889900', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2h', 1, 8),
('Carlos Eduardo Díaz', 'carlos.aud@stocky.com', '3159990011', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2i', 1, 6),
('Mariana López Castro', 'mariana.sop@stocky.com', '3160001122', '$2a$12$eImiTXuWVxfM37uY4JANjO5692GgA19L2j', 0, 9);


INSERT INTO token_recuperacion (token, expira_en, usando, id_usuario) VALUES
('tok_98a7sd98a7sd98a71', '2026-11-12 10:00:00', 0, 2),
('tok_98a7sd98a7sd98a72', '2026-11-12 11:30:00', 1, 4),
('tok_98a7sd98a7sd98a73', '2026-11-12 14:00:00', 0, 5),
('tok_98a7sd98a7sd98a74', '2026-11-12 15:15:00', 1, 6),
('tok_98a7sd98a7sd98a75', '2026-11-12 16:45:00', 0, 7),
('tok_98a7sd98a7sd98a76', '2026-11-13 08:00:00', 0, 8),
('tok_98a7sd98a7sd98a77', '2026-11-13 09:20:00', 1, 3),
('tok_98a7sd98a7sd98a78', '2026-11-13 12:00:00', 0, 9),
('tok_98a7sd98a7sd98a79', '2026-11-13 17:00:00', 0, 10),
('tok_98a7sd98a7sd98a80', '2026-11-14 09:00:00', 0, 1);


INSERT INTO auditoria (accion, fecha_hora, ip, id_usuario) VALUES
('Inicio de sesión exitoso', '2026-11-11 08:00:12', '192.168.1.10', 1),
('Creación de producto nuevo', '2026-11-11 08:15:40', '192.168.1.12', 5),
('Registro de venta FAC-00001', '2026-11-11 09:05:22', '192.168.1.15', 4),
('Actualización de precio de venta', '2026-11-11 09:40:00', '192.168.1.10', 1),
('Consulta de reporte de inventario', '2026-11-11 10:12:33', '192.168.1.18', 3),
('Registro de cliente nuevo', '2026-11-11 10:45:19', '192.168.1.16', 6),
('Atención de alerta de stock bajo', '2026-11-11 11:20:05', '192.168.1.11', 2),
('Ajuste manual de inventario', '2026-11-11 12:00:50', '192.168.1.12', 5),
('Exportación de balance en PDF', '2026-11-11 14:30:10', '192.168.1.19', 9),
('Inhabilitación de usuario inactivo', '2026-11-11 16:10:00', '192.168.1.10', 1);



INSERT INTO proveedor (nombre_empresa, telefono) VALUES
('Distribuidora El Sol S.A.S.', '6012345678'),
('Lácteos y Víveres del Campo', '6018765432'),
('Comercializadora Aseo Total', '6013456789'),
('Bebidas y Refrescos Nacionales', '6014567890'),
('Granos y Cereales La Cosecha', '6015678901'),
('Panadería Industrial El Trigo', '6016789012'),
('Droguería y Cuidado Personal Mayorista', '6017890123'),
('Papelería y Útiles Escolares S.A.', '6018901234'),
('Ferretería y Herramientas del Centro', '6019012345'),
('Dulcería y Pasabocas La Especial', '6010123456');


INSERT INTO categoria (nombre_categoria, descripcion) VALUES
('Aseo y Limpieza', 'Detergentes, jabones, desinfectantes y artículos del hogar'),
('Lácteos y Huevos', 'Leche, quesos, yogures y huevos frescos'),
('Granos y Abarrotes', 'Arroz, frijol, lentejas, pastas y aceite'),
('Bebidas', 'Gaseosas, jugos, aguas y bebidas hidratantes'),
('Panadería y Repostería', 'Pan tajado, ponqués, galletas y tostadas'),
('Cuidado Personal', 'Shampoo, crema dental, desodorantes y jabón de baño'),
('Pasabocas y Dulces', 'Papas fritas, chocolatinas, chicles y confitería'),
('Papelería', 'Cuadernos, esferos, lápices y útiles de oficina'),
('Ferretería Básica', 'Bombillos, cintas aislantes, pegantes y pilas'),
('Droguería OTC', 'Analgésicos de venta libre, curitas y alcohol');


INSERT INTO producto (codigo_barras, nombre, costo, precio_venta, stock_actual, stock_minimo, id_categoria, id_proveedor) VALUES
('7701001001001', 'Detergente en Polvo 1kg', 8500.00, 12000.00, 25, 8, 1, 3),
('7701001001002', 'Leche Entera Bolsa 1L', 3200.00, 4500.00, 4, 12, 2, 2),
('7701001001003', 'Arroz Blanco Premium 500g', 1900.00, 2600.00, 50, 15, 3, 5),
('7701001001004', 'Gaseosa Cola 1.5L', 3500.00, 5000.00, 18, 10, 4, 4),
('7701001001005', 'Pan Tajado Blanco 450g', 4100.00, 5800.00, 3, 6, 5, 6),
('7701001001006', 'Crema Dental Triple Acción 75ml', 3800.00, 5500.00, 22, 5, 6, 7),
('7701001001007', 'Papas Fritas Naturales 150g', 3000.00, 4500.00, 0, 8, 7, 10),
('7701001001008', 'Cuaderno Argollado 100 Hojas', 4500.00, 7000.00, 30, 10, 8, 8),
('7701001001009', 'Bombillo LED Luz Blanca 9W', 3200.00, 5200.00, 14, 5, 9, 9),
('7701001001010', 'Aceite Vegetal Cocina 900ml', 6800.00, 9200.00, 6, 10, 3, 1);


INSERT INTO historial_stock (tipo_movimiento, cantidad, fecha_hora, id_producto) VALUES
('Entrada por compra', 30, '2026-11-08 09:00:00', 1),
('Entrada por compra', 20, '2026-11-08 09:15:00', 2),
('Entrada por compra', 60, '2026-11-08 10:00:00', 3),
('Entrada por compra', 25, '2026-11-09 08:30:00', 4),
('Salida por venta', 5, '2026-11-09 14:20:00', 1),
('Salida por venta', 16, '2026-11-10 11:10:00', 2),
('Ajuste por avería', 2, '2026-11-10 16:00:00', 5),
('Entrada por compra', 30, '2026-11-11 08:00:00', 8),
('Salida por venta', 10, '2026-11-11 10:30:00', 3),
('Salida por venta', 4, '2026-11-11 12:15:00', 10);





INSERT INTO tipo_documento (sigla, nombre_tipo) VALUES
('CC', 'Cédula de Ciudadanía'),
('NIT', 'Número de Identificación Tributaria'),
('CE', 'Cédula de Extranjería'),
('TI', 'Tarjeta de Identidad'),
('PAS', 'Pasaporte'),
('PPT', 'Permiso por Protección Temporal'),
('RUT', 'Registro Único Tributario'),
('NUIP', 'Número Único de Identificación Personal'),
('CD', 'Carné Diplomático'),
('PEP', 'Permiso Especial de Permanencia');


INSERT INTO cliente (numero_documento, nombre_completo, telefono, correo, estado, id_tipo_doc) VALUES
('1012345678', 'Carlos Alberto Mendoza', '3201112233', 'carlos.mendoza@email.com', 1, 1),
('900123456-1', 'Supermercado La Economía S.A.S.', '6015554433', 'compras@laeconomia.com', 1, 2),
('1023456789', 'Ana María Restrepo', '3212223344', 'ana.restrepo@email.com', 1, 1),
('79876543', 'Luis Fernando Salazar', '3103334455', 'luis.salazar@email.com', 1, 1),
('52456789', 'Martha Lucía Vargas', '3154445566', 'martha.vargas@email.com', 1, 1),
('800987654-3', 'Cafetería El Buen Sabor', '6014443322', 'contacto@elbuensabor.com', 1, 2),
('40567890', 'Diana Carolina Ortiz', '3185556677', 'diana.ortiz@email.com', 1, 3),
('1034567890', 'Jorge Iván Castañeda', '3196667788', 'jorge.castaneda@email.com', 1, 1),
('1045678901', 'Paula Andrea Bermúdez', '3007778899', 'paula.bermudez@email.com', 1, 1),
('2222222222', 'Consumidor Final', '3000000000', 'consumidor@stocky.com', 1, 1);


INSERT INTO direccion (ciudad, barrio, detalles, id_cliente) VALUES
('Bogotá', 'Chapinero', 'Calle 53 # 13-40 Apto 201', 1),
('Bogotá', 'Zona Industrial', 'Carrera 30 # 12-50 Bodega 4', 2),
('Bogotá', 'Suba', 'Transversal 91 # 128-15', 3),
('Bogotá', 'Kennedy', 'Calle 38 Sur # 78-22', 4),
('Bogotá', 'Usaquén', 'Carrera 7 # 116-30', 5),
('Bogotá', 'Teusaquillo', 'Avenida Caracas # 36-18 Local 1', 6),
('Bogotá', 'Engativá', 'Calle 72 # 85-10', 7),
('Bogotá', 'Fontibón', 'Carrera 100 # 22-45', 8),
('Bogotá', 'Cedritos', 'Calle 140 # 12-60 Torre 2', 9),
('Bogotá', 'Centro', 'Punto de Venta Principal', 10);





INSERT INTO venta (fecha, total, metodo_pago, estado, id_cliente, id_usuario) VALUES
('2026-11-11 08:30:00', 16500.00, 'Efectivo', 'Completada', 1, 4),
('2026-11-11 09:15:00', 26000.00, 'Transferencia', 'Completada', 2, 4),
('2026-11-11 10:00:00', 15000.00, 'Nequi', 'Completada', 3, 6),
('2026-11-11 10:45:00', 11600.00, 'Efectivo', 'Completada', 4, 7),
('2026-11-11 11:20:00', 16500.00, 'Tarjeta Débito', 'Completada', 5, 6),
('2026-11-11 12:10:00', 14000.00, 'Efectivo', 'Completada', 6, 4),
('2026-11-11 14:05:00', 10400.00, 'Daviplata', 'Completada', 7, 7),
('2026-11-11 15:30:00', 18400.00, 'Tarjeta Crédito', 'Completada', 8, 6),
('2026-11-11 16:40:00', 9000.00, 'Efectivo', 'Completada', 9, 4),
('2026-11-11 17:50:00', 12000.00, 'Efectivo', 'Completada', 10, 7);


INSERT INTO detalle_venta (cantidad, precio_unitario, subtotal, id_venta, id_producto) VALUES
(1, 12000.00, 12000.00, 1, 1),
(10, 2600.00, 26000.00, 2, 3),
(3, 5000.00, 15000.00, 3, 4),
(2, 5800.00, 11600.00, 4, 5),
(3, 5500.00, 16500.00, 5, 6),
(2, 7000.00, 14000.00, 6, 8),
(2, 5200.00, 10400.00, 7, 9),
(2, 9200.00, 18400.00, 8, 10),
(2, 4500.00, 9000.00, 9, 2),
(1, 12000.00, 12000.00, 10, 1);


INSERT INTO factura (numero, fecha, total, id_venta) VALUES
('FAC-00001', '2026-11-11 08:30:05', 16500.00, 1),
('FAC-00002', '2026-11-11 09:15:10', 26000.00, 2),
('FAC-00003', '2026-11-11 10:00:08', 15000.00, 3),
('FAC-00004', '2026-11-11 10:45:12', 11600.00, 4),
('FAC-00005', '2026-11-11 11:20:03', 16500.00, 5),
('FAC-00006', '2026-11-11 12:10:15', 14000.00, 6),
('FAC-00007', '2026-11-11 14:05:09', 10400.00, 7),
('FAC-00008', '2026-11-11 15:30:20', 18400.00, 8),
('FAC-00009', '2026-11-11 16:40:11', 9000.00, 9),
('FAC-00010', '2026-11-11 17:50:04', 12000.00, 10);



INSERT INTO alerta_inventario (tipo, fecha, mensaje, estado, id_producto, id_usuario) VALUES
('Stock Bajo', '2026-11-11 09:00:00', 'Leche Entera Bolsa 1L tiene 4 unidades (mínimo: 12).', 'Activa', 2, NULL),
('Stock Bajo', '2026-11-11 10:46:00', 'Pan Tajado Blanco 450g tiene 3 unidades (mínimo: 6).', 'Activa', 5, NULL),
('Agotado', '2026-11-11 11:15:00', 'Papas Fritas Naturales 150g se ha quedado sin existencias (0 unidades).', 'Activa', 7, NULL),
('Stock Bajo', '2026-11-11 15:31:00', 'Aceite Vegetal Cocina 900ml tiene 6 unidades (mínimo: 10).', 'Activa', 10, NULL),
('Stock Bajo', '2026-11-08 08:30:00', 'Detergente en Polvo 1kg alcanzó nivel mínimo.', 'Atendida', 1, 5),
('Stock Bajo', '2026-11-08 09:00:00', 'Arroz Blanco Premium 500g requiere reposición.', 'Atendida', 3, 8),
('Agotado', '2026-11-09 08:00:00', 'Gaseosa Cola 1.5L agotada en vitrina.', 'Atendida', 4, 5),
('Stock Bajo', '2026-11-09 14:00:00', 'Cuaderno Argollado 100 Hojas con inventario bajo.', 'Atendida', 8, 8),
('Stock Bajo', '2026-11-10 10:00:00', 'Crema Dental Triple Acción con 5 unidades restantes.', 'Atendida', 6, 2),
('Stock Bajo', '2026-11-10 15:00:00', 'Bombillo LED Luz Blanca 9W próximo a agotarse.', 'Atendida', 9, 1);



INSERT INTO reporte (tipo, fecha_generacion, formato, id_usuario) VALUES
('Ventas del Día', '2026-11-11 18:00:00', 'PDF', 1),
('Estado General de Inventario', '2026-11-11 18:05:00', 'Excel', 5),
('Productos con Mayor Rotación', '2026-11-11 18:10:00', 'PDF', 3),
('Productos con Stock Bajo', '2026-11-11 18:15:00', 'Excel', 8),
('Balance Mensual de Ventas', '2026-11-10 19:00:00', 'PDF', 3),
('Historial de Movimientos de Stock', '2026-11-10 17:30:00', 'Excel', 9),
('Ventas por Vendedor', '2026-11-09 18:45:00', 'PDF', 2),
('Clientes Frecuentes y Compras', '2026-11-09 16:20:00', 'Excel', 1),
('Rentabilidad por Categoría', '2026-11-08 18:00:00', 'PDF', 3),
('Auditoría de Accesos al Sistema', '2026-11-08 17:00:00', 'PDF', 9)