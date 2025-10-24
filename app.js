const express = require('express');
const app=express();
app.use(express.json())
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken')
const {open}=require('sqlite');
const sqlite3 = require('sqlite3');
const path  = require("path");
const dbPath = path.join(__dirname,'covid19IndiaPortal.db');





let db=null;

const initiateDBandServer=async()=>{
    try{
      db=await open({
          filename : dbPath,
          driver : sqlite3.Database
      })
      app.listen(3000,()=>{
            console.log('Server running on http://localhost:3000/');
        })
    }
    catch(err){
        console.log(`DB ERROR :${err}`)
    }   
}

initiateDBandServer();

app.get('/user/',async(request,response)=>{
    const getUserQuery = `select * from  user`;
    const userArray=  await db.all(getUserQuery);
    response.send(userArray)
});
app.post('/register/',async(request,response)=>{
    
    let jwtToken ;
     const authHeader=request.headers["authorization"];
     if (authHeader!==undefined){
        jwtToken=authHeader.split(' ')[1]
     }
     if (authHeader===undefined){
         response.status(401);
         response.send("Invalid Access Token")
     }
     else{
         jwt.verify(jwtToken,'My_Secret_Token',async(error,payload)=>{
             if(error){
                 response.status(401);
                 response.send('Invalid Access Token');

             }
             else{
                    const {username,name,password,gender,location} = request.body;
                    const getUserQuery = `SELECT * from user where username like '${username}';`;
                    const dbUser = await db.get(getUserQuery);
                    const hashedPassword = await  bcrypt.hash(password,10)
                    if (dbUser === undefined){
                        const addUserQuery = `INSERT INTO user (username,name,password,gender,location)
                                             VALUES ('${username}',
                                                     '${name}',
                                                     '${hashedPassword}',
                                                     '${gender}',
                                                     '${location}');`;
                    await db.run(addUserQuery);
                    response.send(`user register successfully`)


                    }
                    else{
                        response.status(400);
                        response.send("User Already Exists")
                    }

             }
             
         })
     }
   
});

// login user Api 


app.post('/login/',async(request,response)=>{

    const {username,password}=request.body;
    const getUserQuery = `SELECT * FROM user where username like '${username}';`;
    const dbUser = await db.get(getUserQuery)
    if (dbUser === undefined){
        response.status(400);
        response.send(`Invalid user`)

    }
    else{
        const isPasswordMatched = await bcrypt.compare(password,dbUser.password);
        if (isPasswordMatched===true){

            const payload = {
                username : username
            }

            const jwtToken = jwt.sign(payload,"My_Secret_Token");
            response.send({jwtToken:jwtToken})
             

        }
        else{
            response.status(400);
            response.send('Invalid Password');
        }
        
    }

});

//user Change Password 

app.put("/change-password/",async(request,response)=>{
    
     
    let jwtToken ;
    const authHeader = request.headers["authorization"];
    console.log(authHeader)
    if (authHeader !== undefined){
        jwtToken = authHeader.split(' ')[1]         
    }
    
    if (authHeader === undefined){
        response.send(401);
        response.send('Invalid Access Token');
    }
    else{
        jwt.verify(jwtToken,'My_Secret_Token',async(error,payload)=>{
             if (error){
                 response.status(401);
                 response.send(`Invalid Access Token`);
             }
             else{
                 
                const {username,oldPassword,newPassword} = request.body;
                const getUserQuery = `SELECT * FROM user where username like '${username}';`;
                const dbUser = await db.get(getUserQuery);
                if (dbUser === undefined){
                    response.status(400);
                    response.send(`Invalid user`)        
                }
                else{
                    const isCurrentPasswordMatch = await bcrypt.compare(oldPassword,dbUser.password);
                    if (isCurrentPasswordMatch === true){
                           const newHashedPassword =await bcrypt.hash(newPassword,10); 
                           const updatePasswordQuery = `Update user 
                                                        SET 
                                                           password = '${newHashedPassword}'
                                                          where username  = '${username}' ;`;
                           await db.run(updatePasswordQuery);
                           response.send(`Password updated successfully`);                               
                    }
                    else{
                        response.status(400);
                        response.send("Password didn't match")
                    }

                }    

             }
        })
    }

    


});
// Get books API  

app.get('/states/',async(request,response)=>{
   
    let jwtToken ;
    const authHeader = request.headers["authorization"];
    console.log(authHeader)
    if (authHeader !== undefined){
        jwtToken = authHeader.split(' ')[1]         
    }
    
    if (authHeader === undefined){
        response.send(401);
        response.send('Invalid Access Token');
    }
    else{
        jwt.verify(jwtToken,'My_Secret_Token',async(error,payload)=>{
             if (error){
                 response.status(401);
                 response.send(`Invalid Access Token`);
             }
             else{
                 
                        const {offset,limit}=request.query ;
                        const getBooksQuery =`SELECT * from state order by state_id limit '${limit}' offset'${offset}';`;
                        const stateArray = await db.all(getBooksQuery)
                        response.send(stateArray);

             }
        })
    }

    
});



