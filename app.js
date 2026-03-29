// let btn = document.querySelector("button");

// btn.addEventListener("click", async ()=>{
//     let fact =await getFact();
//     console.log(fact);
//     let p = document.querySelector("p");
//     p.innerText = fact;
// });


// let url = "https://catfact.ninja/fact";


// async function getFact(){
//     try {
//         let res = await axios.get(url);
//         return res.data.fact;
//     } catch(e) {
//         console.log("error - ", e);
//         return "no fact found"
//     }
// }


// let url = "https://api.potterdb.com/";

// let url = "https://www.reddit.com/r/Wallstreetbets/top.json";
let url ="https://world.openfoodfacts.org/api/v0/product/737628064502.json";
async function apiTest() {
    try{
        let res= await axios.get(url);
        console.log(res.data);
    }
    catch(e){
        console.log("error - ", e);
    }
    
}