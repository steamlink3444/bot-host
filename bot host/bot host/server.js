const express = require("express")
const sqlite3 = require("sqlite3").verbose()
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const { Client, GatewayIntentBits } = require("discord.js")
const bodyParser = require("body-parser")
const path = require("path") // <-- added this

const app = express()
app.use(bodyParser.json())
app.use(express.static("public"))

// Serve index.html on root
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"))
})

const SECRET = process.env.SECRET || "supersecret"

// Database
const db = new sqlite3.Database("database.db")

db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT,
    password TEXT
)`)

db.run(`CREATE TABLE IF NOT EXISTS bots (
    id INTEGER PRIMARY KEY,
    username TEXT,
    token TEXT
)`)

const runningBots = {}

function startBot(username, token){
    const client = new Client({ intents:[GatewayIntentBits.Guilds] })
    client.once("ready", () => console.log("Bot started:", client.user.tag))
    client.login(token)
    runningBots[username] = client
}

// REGISTER
app.post("/register", async (req,res)=>{
    const hash = await bcrypt.hash(req.body.password,10)
    db.run("INSERT INTO users(username,password) VALUES(?,?)",[req.body.username,hash])
    res.send("Account created")
})

// LOGIN
app.post("/login",(req,res)=>{
    db.get("SELECT * FROM users WHERE username=?",[req.body.username], async (err,user)=>{
        if(!user) return res.send("User not found")
        const valid = await bcrypt.compare(req.body.password,user.password)
        if(!valid) return res.send("Wrong password")
        const token = jwt.sign({username:user.username},SECRET)
        res.json({token})
    })
})

// ADD BOT
app.post("/addbot",(req,res)=>{
    const {username,token} = req.body
    db.run("INSERT INTO bots(username,token) VALUES(?,?)",[username,token])
    res.send("Bot added")
})

// START BOT
app.post("/startbot",(req,res)=>{
    const {username} = req.body
    db.get("SELECT * FROM bots WHERE username=?",[username],(err,bot)=>{
        if(!bot) return res.send("No bot")
        startBot(username,bot.token)
        res.send("Bot started")
    })
})

// Dynamic port for Render
const PORT = process.env.PORT || 3000
app.listen(PORT,()=>console.log(`Server running on port ${PORT}`))


const path = require("path")

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"))
})

