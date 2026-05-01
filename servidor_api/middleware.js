const jwt = require('jsonwebtoken');
require('dotenv').config(); // Cargar .env

// Usar la variable de entorno. Si no existe, usa una por defecto (insegura).
const JWT_SECRET = process.env.JWT_SECRET;

const verificarToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; 

    if (!token) {
        return res.status(401).json({ message: 'Acceso denegado. No se proporcionó token.' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (ex) {
        res.status(400).json({ message: 'Token inválido.' });
    }
};

module.exports = verificarToken;