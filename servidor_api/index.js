require('dotenv').config(); // <-- ¡NUEVO! Carga las variables de entorno PRIMERO
const express = require('express');
const cors = require('cors');
const path = require('path'); 
const cron = require('node-cron');     // El "reloj"
const axios = require('axios');       // Para enviar la notificación
const db = require('./db.js');        // El reloj necesita la BD

// Importamos las rutas
const medicamentosRoutes = require('./routes/medicamentos');
const authRoutes = require('./routes/auth'); 

const app = express();

// Middlewares
app.use(cors()); 
app.use(express.json()); 
// Crear la carpeta 'uploads' si no existe
const fs = require('fs');
const dir = './uploads';
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
}
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- Rutas Principales ---
app.use('/api/auth', authRoutes); 
app.use('/medicamentos', medicamentosRoutes);

// ==================================================================
//  EL "RELOJ" (CRON JOB) - Sin cambios
// ==================================================================
cron.schedule('* * * * *', () => {
    console.log('RELOJ: Revisando dosis pendientes...');

    const q = `
        SELECT 
            m.nombre, 
            u.push_token
        FROM medicamentos m
        JOIN users u ON m.user_id = u.id
        WHERE 
            u.push_token IS NOT NULL 
            AND DATE_ADD(m.ultima_toma, INTERVAL m.frecuencia_horas HOUR) 
                BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 1 MINUTE)
    `;

    db.query(q, (err, results) => {
        if (err) {
            console.error('Error en cron job (query):', err);
            return;
        }

        if (results.length > 0) {
            console.log(`RELOJ: ¡Encontradas ${results.length} notificaciones para enviar!`);
            
            const messages = [];
            for (const med of results) {
                messages.push({
                    to: med.push_token,
                    sound: 'default',
                    title: '¡Hora de tu Medicina! 💊',
                    body: `Es hora de tomar tu ${med.nombre}.`
                });
            }

            axios.post('https://exp.host/--/api/v2/push/send', messages, {
                headers: {
                    'Accept': 'application/json',
                    'Accept-encoding': 'gzip, deflate',
                    'Content-Type': 'application/json',
                }
            }).catch(pushError => {
                console.error('Error al enviar Push Notification:', pushError.message);
            });
        }
    });
});
// ==================================================================


// Iniciar el servidor
// Render o Railway asignarán el puerto automáticamente
const PORT = process.env.PORT || 3001; 
app.listen(PORT, () => {
    console.log(`Servidor API corriendo en el puerto ${PORT}`);
});
``