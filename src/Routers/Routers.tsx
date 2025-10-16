import { Routes,Route,BrowserRouter as Router } from "react-router-dom";
import { Home, ImagePage, RealtimePage } from "../Page";



const Routers =()=>{
    return(
        <Router>
            <Routes>
                <Route path="/" element={<Home/>}/>
                <Route path="/image" element={<ImagePage/>}/>
                <Route path="/realtime" element={<RealtimePage/>}/>
            </Routes>
        </Router>
    )
}
export default Routers;