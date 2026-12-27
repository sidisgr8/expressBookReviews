const express = require('express');
const session = require('express-session');
const {randomBytes} = require('node:crypto');
const app = express();
app.use(express.json({limit:'10kb'}));
app.use(session({secret:randomBytes(32).toString('hex'),resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'strict',maxAge:1800000}}));
app.use('/customer',require('./router/auth_users').authenticated);
app.use('/',require('./router/general').general);
app.listen(5000,'127.0.0.1',()=>console.log('Bookshop ready on http://127.0.0.1:5000'));
