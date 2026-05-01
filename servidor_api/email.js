const nodemailer = require('nodemailer');
require('dotenv').config(); 

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,              // Cambiamos al puerto estándar de envío
    secure: false,          // Para puerto 587 esto debe ser FALSE (se encripta después)
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    // ESTO ES CLAVE PARA ARREGLAR EL TIMEOUT:
    tls: {
        ciphers: 'SSLv3'
    },
    // Forzamos IPv4 porque a veces Node intenta usar IPv6 y falla en la nube
    family: 4 
});

const sendResetCode = async (to, code) => {
    // Verificación de seguridad (Opcional: para ver en logs si carga las variables)
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.error("ERROR: Faltan las variables de entorno EMAIL_USER o EMAIL_PASS");
        return;
    }

    const mailOptions = {
        from: `"MedReminder App" <${process.env.EMAIL_USER}>`, // IMPORTANTE: Debe coincidir con el user
        to: to,
        subject: 'Tu código de recuperación de contraseña',
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                <h2>Recuperación de Contraseña</h2>
                <p>Tu código de recuperación es:</p>
                <p style="font-size: 24px; font-weight: bold; letter-spacing: 2px; color: #007AFF;">
                    ${code}
                </p>
                <p>Este código expirará en 15 minutos.</p>
            </div>
        `
    };

    try {
        // Capturamos la respuesta de Gmail
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Email enviado exitosamente.');
        console.log('📨 Message ID:', info.messageId); // Si ves esto en los logs, el correo SALIÓ de tu servidor
        console.log('Destinatario:', to);
    } catch (error) {
        console.error('❌ Error CRÍTICO al enviar email:', error);
    }
};

module.exports = { sendResetCode };
