const express = require('express');
const db = require('../db');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken'); 
const { sendResetCode } = require('../email.js');
const verificarToken = require('../middleware.js');
const router = express.Router();

// ¡DEBES CAMBIAR ESTO por una frase secreta larga y aleatoria!
const JWT_SECRET = process.env.JWT_SECRET;

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email y contraseña son requeridos." });

    try {
        const qSelect = "SELECT * FROM users WHERE email = ?";
        db.query(qSelect, [email], async (err, data) => {
            if (err) return res.status(500).json(err);
            if (data.length > 0) return res.status(409).json({ message: "El email ya está registrado." });

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            const qInsert = "INSERT INTO users (email, password) VALUES (?, ?)";
            db.query(qInsert, [email, hashedPassword], (err, result) => {
                if (err) return res.status(500).json(err);
                return res.status(201).json({ message: "Usuario registrado exitosamente." });
            });
        });
    } catch (error) {
        res.status(500).json({ message: "Error en el servidor", error });
    }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email y contraseña son requeridos." });

    const qSelect = "SELECT * FROM users WHERE email = ?";
    db.query(qSelect, [email], async (err, data) => {
        if (err) return res.status(500).json(err);
        const user = data[0];
        if (!user) return res.status(404).json({ message: "Email o contraseña incorrectos." });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Email o contraseña incorrectos." });

        const payload = { userId: user.id, email: user.email };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
        res.json({ message: "Inicio de sesión exitoso.", token: token });
    });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email es requerido." });

    const qSelect = "SELECT * FROM users WHERE email = ?";
    db.query(qSelect, [email], async (err, data) => {
        if (err) return res.status(500).json(err);
        const user = data[0];
        if (!user) {
            return res.status(200).json({ message: "Si existe una cuenta con este email, se ha enviado un código." });
        }

        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

        const qUpdate = "UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE email = ?";
        db.query(qUpdate, [code, expires, email], (err, result) => {
            if (err) return res.status(500).json(err);
            sendResetCode(email, code);
            return res.status(200).json({ message: "Si existe una cuenta con este email, se ha enviado un código." });
        });
    });
});

// POST /api/auth/reset-password
router.post('/reset-password', (req, res) => {
    const { email, token, newPassword } = req.body;
    if (!email || !token || !newPassword) {
        return res.status(400).json({ message: "Faltan campos." });
    }

    const qSelect = "SELECT * FROM users WHERE email = ? AND reset_token = ? AND reset_token_expires > NOW()";
    db.query(qSelect, [email, token], async (err, data) => {
        if (err) return res.status(500).json(err);
        const user = data[0];
        if (!user) {
            return res.status(400).json({ message: "Código inválido o expirado. Intenta de nuevo." });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        const qUpdate = "UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?";
        db.query(qUpdate, [hashedPassword, user.id], (err, result) => {
            if (err) return res.status(500).json(err);
            return res.status(200).json({ message: "Contraseña actualizada exitosamente." });
        });
    });
});

// POST /api/auth/save-push-token
router.post('/save-push-token', verificarToken, (req, res) => {
    const { token } = req.body;
    const userId = req.userId; 

    if (!token) {
        return res.status(400).json({ message: "Token es requerido." });
    }

    const q = "UPDATE users SET push_token = ? WHERE id = ?";
    db.query(q, [token, userId], (err, data) => {
        if (err) {
            console.error("Error al guardar push token:", err);
            return res.status(500).json(err);
        }
        console.log(`Push token guardado para usuario ${userId}`);
        res.status(200).json({ message: "Push token guardado." });
    });
});

module.exports = router;