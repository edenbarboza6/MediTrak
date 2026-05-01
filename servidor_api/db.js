const mysql = require('mysql2');
require('dotenv').config();

// Configuración base (leída desde .env o las variables de Railway)
const connectionConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    port: process.env.DB_PORT || 3306,
    
   
    ssl: {
        "rejectUnauthorized": false 
    }
};

// Crear la conexión
const db = mysql.createConnection(connectionConfig);

// Conectar
db.connect(err => {
    if (err) {
        if (err.code === 'ECONNREFUSED') {
            console.error("Error: Conexión rechazada. ¿Está encendido el servidor de BD?");
        } else {
            console.error("Error al conectar a la base de datos:", err);
        }
        return;
    }
    
    // Mensaje de éxito simplificado
    console.log("Conectado exitosamente a la base de datos en la nube.");
});

module.exports = db;
