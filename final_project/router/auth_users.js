const authenticated = require('express').Router();
const books = require('./booksdb');
const {randomBytes,scrypt,timingSafeEqual} = require('node:crypto');
const derive = require('node:util').promisify(scrypt);
const users = new Map();
async function register(req,res,next) {
  const {username,password}=req.body||{};
  if(typeof username!=='string'||!/^[a-zA-Z][a-zA-Z0-9_]{2,30}$/.test(username)||typeof password!=='string'||password.length<10)
    return res.status(400).json({error:'Use a valid username and at least ten password characters'});
  try {
    const salt=randomBytes(16), hash=await derive(password,salt,64);
    if(users.has(username))return res.status(409).json({error:'Username unavailable'});
    users.set(username,{salt,hash});
    res.status(201).json({message:'User successfully registered. You can now login.'});
  } catch(err){next(err)}
}
authenticated.post('/login',async(req,res,next)=>{
  const {username,password}=req.body||{};
  const user=users.get(username);
  try {
    if(!user||typeof password!=='string'||!timingSafeEqual(user.hash,await derive(password,user.salt,64)))
      return res.status(401).json({error:'Invalid credentials'});
    req.session.regenerate(err=>{
      if(err)return next(err);
      req.session.user=username;
      res.json({message:'Login successful',username});
    });
  } catch(err){next(err)}
});
authenticated.use('/auth',(req,res,next)=>req.session.user?next():res.status(401).json({error:'Login required'}));
authenticated.route('/auth/review/:isbn')
.all((req,res,next)=>{
  if(!Object.hasOwn(books,req.params.isbn))return res.status(404).json({error:'Unknown ISBN'});
  req.reviews=books[req.params.isbn].reviews;
  next();
})
.put((req,res)=>{
  const text=req.query.review??req.body?.review;
  if(typeof text!=='string'||!text.trim())return res.status(400).json({error:'Review required'});
  req.reviews[req.session.user]=text.trim();
  res.json({message:'Review added or updated',reviews:req.reviews});
})
.delete((req,res)=>{
  if(!Object.hasOwn(req.reviews,req.session.user))return res.status(404).json({error:'No review by this user'});
  delete req.reviews[req.session.user];
  res.json({message:'Review deleted',reviews:req.reviews});
});
module.exports={authenticated,register};
