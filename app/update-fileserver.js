const express = require('express');
const path = require('path');
const listen_port = 11061;


const expressApp = express();
expressApp.use(express.static(path.join(__dirname, '../dist/')));
const server = expressApp.listen(listen_port);

