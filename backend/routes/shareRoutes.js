const express = require('express');
const { getPublicSharedPreview } = require('../controllers/projectController');

const router = express.Router();

router.get('/:token', getPublicSharedPreview);

module.exports = router;
