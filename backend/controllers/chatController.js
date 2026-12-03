const { processMessage } = require('../services/chatEngine');

// @route POST /api/chat  body: { text }  ->  { reply }
// Replaces the old socket.io 'chatMessage' event; the user always comes from the JWT, never the body.
exports.sendMessage = async (req, res) => {
    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim() || text.length > 500) {
        return res.status(400).json({ success: false, message: 'Message must be 1-500 characters.' });
    }
    try {
        const reply = await processMessage(text, req.user);
        res.status(200).json({ success: true, reply });
    } catch (error) {
        console.error('Chat engine error:', error);
        res.status(500).json({ success: false, reply: 'Sorry, I ran into an issue.' });
    }
};
