const general=require('express').Router();
const books=require('./booksdb');
const axios=require('axios');
general.post('/register',require('./auth_users').register);
general.get('/',(req,res)=>res.json(books));
general.get(['/isbn/:isbn','/review/:isbn'],(req,res)=>{
  const {isbn}=req.params;
  if(!Object.hasOwn(books,isbn))return res.status(404).json({error:'Unknown ISBN'});
  res.json(req.path.startsWith('/review/')?books[isbn].reviews:books[isbn]);
});
for(const key of ['author','title']){
  general.get('/'+key+'/:value',(req,res)=>{
    const matches=Object.entries(books).filter(([,book])=>book[key].toLowerCase()===req.params.value.toLowerCase());
    res.status(matches.length?200:404).json(Object.fromEntries(matches));
  });
}
const client=axios.create({baseURL:'http://127.0.0.1:5000',timeout:5000,proxy:false});
async function getAllBooks(){return (await client.get('/')).data}
function getBookByISBN(isbn){return client.get('/isbn/'+encodeURIComponent(isbn)).then(r=>r.data)}
async function getBooksByAuthor(author){return (await client.get('/author/'+encodeURIComponent(author))).data}
async function getBooksByTitle(title){return (await client.get('/title/'+encodeURIComponent(title))).data}
module.exports={general,getAllBooks,getBookByISBN,getBooksByAuthor,getBooksByTitle};
