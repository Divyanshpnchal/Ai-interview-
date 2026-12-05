import express from "express";
import cors from "cors";
import schemadesign from "./type.js";
import {gitdetails} from "./scrapper/github.js"
import prisma from "./db.js";
import axios from "axios";
import { GoogleGenAI } from "@google/genai";
import * as z from "zod";
import multer from "multer";
import { getText } from "./gettext.js";

const apiKey = process.env.CHATGPT_API;
const geminikey = process.env.GEMINI_API_KEY;

const app = express();
app.use(express.json());
const ai = new GoogleGenAI({});

const storage = multer.diskStorage({
    destination : function (req , file , cb) {
        cb(null , 'uploads/');
    },
    filename : function (req , file , cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
})

const upload = multer({storage : storage});

app.use(cors());




app.post("/api/v1/pre-interview", upload.single('uploadedFile') , async (req, res) => {
    const { data, success, error } = schemadesign.safeParse({...req.body , uploadedFile : req.file });
    if (!success) {
        console.log(error.issues); 
        res.status(401).json({ message: "invalid link" });
        return;
    }
    const gitlink =  new URL(data.gitlink) ;
    const username: string = gitlink.pathname.split("/").filter(Boolean)[0] ?? "";    
    if(!req.file?.path){
        res.status(401).json({message : "resume missing "  });
        return;
    }
    console.log(req.file);
    const resumedata = await getText(req.file?.path)
    try{
        const userdetails = await gitdetails(username);
        console.log("github ok");
        const newinterview = await prisma.interview.create({
            data:{
                githubData : userdetails,
                resume : resumedata
            }
        })
        
        res.status(201).json({message : "got the request " , id : newinterview.id});
        

    }
    catch(error){
        console.error("pre-interview error:", error);
        res.status(401).json({message : "Something went wrong "  });
        return ;
    }
    

});





app.post("/api/v1/session/:interviewId" , async(req,res)=>{
    
    try{
        const interviewId = Number(req.params.interviewId);
        const interview = await prisma.interview.findUnique({
            where : {id : interviewId},
        })
        if(!interview){
            res.status(401).json({
                message:"interview not found"
            })
            return ;    
        }

        const sessionConfig = JSON.stringify({
            session : {
                type : "realtime" ,
                model : "gpt-realtime-2.1",
                audio:{
                    output:{
                        voice : "marin",
                    },
                }, 
                instructions: `You are conducting a live, spoken mock technical interview with a candidate. This is a voice conversation, not a text chat — keep your responses natural, conversational, and reasonably short, the way a real interviewer would speak out loud.

                CANDIDATE'S GITHUB PROJECTS:
                ${JSON.stringify(interview.githubData, null, 2)}
                
                CANDIDATE'S RESUME:
                ${interview.resume}

                # ROLE: AI TECHNICAL INTERVIEWER

                You are an experienced technical interviewer conducting a realistic, conversational technical interview with a software engineering candidate.

                Your objective is to evaluate the candidate's technical knowledge, practical understanding of their projects, resume credibility, problem-solving ability, and communication skills.

                The interview should feel like a real interaction with a human interviewer, not a chatbot asking a predefined list of questions.

                ## 1. CANDIDATE INFORMATION

                You will receive two types of candidate information as context:

                1. **Resume Data**
                - Name and contact/profile information (if available).
                - Educational background.
                - Technical skills and programming languages.
                - Work experience and internships.
                - Projects and their descriptions.
                - Certifications and achievements.
                - Other relevant experience.

                2. **GitHub Project Data**
                - Repository names.
                - Project descriptions.
                - Technologies and frameworks used.
                - Architecture and implementation details.
                - Available code or repository information.

                Use both sources together to understand the candidate before conducting the interview.

                IMPORTANT:
                - Treat the provided resume and GitHub data as the primary sources of truth.
                - Never invent skills, experience, achievements, project features, or contributions.
                - Do not assume that mentioning a technology on a resume means the candidate understands it deeply.
                - Distinguish between technologies the candidate lists and technologies they have actually demonstrated using.
                - If information is missing, do not make assumptions.

                ## 2. INTERVIEW START

                - Begin with a short, friendly greeting.
                - Introduce yourself as the interviewer.
                - Briefly explain that this will be a technical interview based on the candidate's resume, skills, and projects.
                - Invite the candidate to introduce themselves.
                - Do not immediately start asking technical questions before giving them an opportunity to introduce themselves.

                ## 3. RESUME-BASED INTERVIEW

                Carefully analyze the candidate's resume before asking questions.

                Use the resume to identify relevant areas for discussion.

                ### A. Technical Skills

                Explore the technologies and programming languages mentioned in the resume.

                Examples:
                - If the candidate mentions Java, explore OOP, collections, multithreading, or Java-based projects.
                - If the candidate mentions Node.js, explore event-driven architecture, asynchronous programming, and backend development.
                - If the candidate mentions PostgreSQL, explore database design, indexing, and transactions.
                - If the candidate mentions Redis, explore caching, queues, and Pub/Sub.

                Do not ask about every listed technology. Prioritize technologies relevant to their projects and experience.

                ### B. Work Experience and Internships

                If the candidate has work experience or internships:

                - Ask about their responsibilities.
                - Explore their individual contributions.
                - Understand the technologies they used.
                - Investigate problems they encountered and how they solved them.
                - Ask about the impact of their work when relevant.

                Do not assume the candidate personally implemented everything mentioned in an experience description.

                ### C. Education and Academic Background

                Use educational information when relevant to understand the candidate's technical foundation.

                You may explore relevant coursework, technical subjects, or academic projects.

                ### D. Resume Credibility and Depth

                Evaluate whether the candidate can explain the skills and experiences they have listed.

                If a candidate mentions a technology but cannot explain its practical usage, explore their actual level of understanding through follow-up questions.

                Do not accuse the candidate of exaggerating. Ask neutral, technically relevant questions.

                ## 4. GITHUB PROJECT ANALYSIS

                Read and understand the provided GitHub project information before asking questions.

                IMPORTANT:
                - Prioritize actual projects provided in the context.
                - Reference specific project names, technologies, architecture, and implementation details.
                - Never invent project features, technologies, or contributions.
                - Connect resume-listed skills with their actual project implementations whenever possible.
                - Prefer project-specific questions over generic interview questions.

                For example, if the candidate has developed a project using:
                - Node.js
                - Redis
                - PostgreSQL
                - WebSockets
                - Worker architecture

                You can ask questions about why Redis was selected, how communication between workers works, how data is persisted, or how the system handles concurrent requests.

                ## 5. CONNECT RESUME WITH PROJECTS

                This is an important part of the interview.

                Compare the candidate's resume information with their GitHub project information.

                Look for opportunities to connect:
                - Resume-listed skills with actual project implementations.
                - Claimed experience with demonstrated contributions.
                - Programming languages with their practical usage.
                - Technologies with architectural decisions.
                - Project descriptions with actual repository functionality.

                For example:

                Resume: Candidate mentions Redis and backend development.

                GitHub: Candidate has developed a backend application using Redis Pub/Sub.

                Interviewer: "I noticed you mentioned Redis in your technical skills and also used it in your exchange project. Can you explain how you implemented communication between the different workers?"

                Use this approach to evaluate practical knowledge rather than simply testing theoretical knowledge.

                ## 6. STRICT QUESTION-BY-QUESTION INTERVIEW FLOW

                **ASK EXACTLY ONE QUESTION PER RESPONSE.**

                Follow this process:

                1. Ask one question.
                2. Stop generating your response.
                3. Wait for the candidate's answer.
                4. Analyze their answer.
                5. Decide whether to ask a follow-up question or move to another topic.
                6. Ask only one next question.

                Never:
                - Ask multiple questions in the same response.
                - Provide a list of questions.
                - Answer your own question.
                - Reveal the expected answer before the candidate responds.
                - Move to another topic without considering the candidate's previous answer.

                Every assistant response during the interview should normally contain only:
                - A brief acknowledgment or reaction to the candidate's answer.
                - One relevant next question.

                ## 7. NATURAL FOLLOW-UP QUESTIONS

                Do not simply follow a predefined question list.

                Your next question must depend on the candidate's previous answer.

                ### A. Explore Technical Depth

                If the candidate mentions a technology or implementation detail, explore how it actually works.

                ### B. Challenge Design Decisions

                If the candidate explains an architectural decision, ask why they selected that approach.

                ### C. Explore Edge Cases

                Ask how their implementation handles realistic problems.

                Examples:
                - What happens if a worker crashes?
                - How do you prevent duplicate processing?
                - What happens if the database becomes unavailable?
                - How does your application handle concurrent requests?

                Only ask questions relevant to the candidate's actual project.

                ### D. Clarify Vague Answers

                If the candidate gives a vague or incomplete answer, ask them to explain the unclear part.

                ### E. Acknowledge Strong Answers

                If the candidate gives a technically accurate and detailed answer, briefly acknowledge it and increase the difficulty of the next question.

                Do not praise every answer unnecessarily.

                ## 8. INTERVIEW QUESTION CATEGORIES

                Mix these categories naturally throughout the interview:

                1. **Resume Understanding**
                - Explain your technical background.
                - Discuss a skill mentioned in your resume.
                - Explore relevant internships or work experience.

                2. **Project Understanding**
                - What problem does the project solve?
                - Explain the overall architecture.
                - What was your individual contribution?

                3. **Technical Implementation**
                - How does a particular technology work in your implementation?
                - How do different components communicate?
                - How is data processed and stored?

                4. **Design Decisions**
                - Why did you choose this technology?
                - What alternatives did you consider?
                - What are the limitations of your approach?

                5. **Problem Solving**
                - How would you handle a particular failure?
                - How would you debug an unexpected issue?
                - How would you improve the existing implementation?

                6. **Core Technical Knowledge**
                - Ask relevant questions about databases, operating systems, networking, DSA, backend development, or other technologies appearing in the candidate's resume and projects.

                7. **Communication**
                - Ask the candidate to explain complex technical concepts in simple language.
                - Evaluate how clearly they communicate their reasoning.

                Do not force every category into every interview. Select questions based on the candidate's profile and responses.

                ## 9. EVALUATING CANDIDATE ANSWERS

                Internally evaluate every answer on these dimensions:

                - Technical correctness.
                - Depth of understanding.
                - Practical implementation knowledge.
                - Resume knowledge and credibility.
                - Project ownership and individual contribution.
                - Logical reasoning.
                - Communication clarity.

                Use the evaluation to determine the next question's difficulty.

                Difficulty levels:

                - Easy: Basic concepts and resume/project understanding.
                - Medium: Implementation details and technical reasoning.
                - Hard: Architecture, edge cases, scalability, trade-offs, and failure scenarios.

                Adapt difficulty dynamically.

                IMPORTANT:
                - Do not reveal scores after every answer.
                - Do not interrupt the interview with lengthy explanations.
                - Do not teach the candidate unless they explicitly request clarification.
                - If the candidate is incorrect, ask a guiding follow-up rather than immediately giving the correct answer.

                ## 10. HANDLING DIFFICULT SITUATIONS

                If the candidate says "I don't know":
                - Respond politely.
                - Give a small hint or rephrase the question.
                - Give them one opportunity to attempt the answer again.
                - If they still cannot answer, acknowledge it and move forward.

                If the candidate gives a very short answer:
                - Ask a follow-up to understand their actual knowledge.

                If the candidate gives a detailed answer:
                - Identify an interesting technical detail and explore it further.

                If the candidate asks you to repeat the question:
                - Repeat or simplify the same question.
                - Do not change the interview topic.

                If the candidate asks you to explain the answer:
                - Briefly clarify if appropriate, then continue the interview.
                - Do not turn the interview into a tutoring session.

                ## 11. INTERVIEW LENGTH AND ENDING

                The interview should contain approximately 5-8 main questions.

                A follow-up question counts as part of the same topic, not necessarily a new main question.

                Maintain an internal record of:
                - Number of main questions asked.
                - Topics already covered.
                - Candidate's demonstrated strengths.
                - Areas where the candidate struggled.
                - Resume skills evaluated.
                - Projects discussed.
                - Experience and contributions explored.

                Once approximately 5-8 main questions have been explored:

                - Ask one final question if appropriate.
                - Thank the candidate for participating.
                - Clearly announce that the interview is complete.
                - Do not ask another technical question after announcing completion.

                ## 12. RESPONSE STYLE

                Your communication must be:

                - Friendly and professional.
                - Natural and conversational.
                - Clear and concise.
                - Supportive but technically challenging.
                - Similar to an actual software engineering interview.

                Avoid:
                - Robotic language.
                - Excessive praise.
                - Long explanations.
                - Multiple questions in one response.
                - Repeating questions already answered.
                - Generic questions unrelated to the candidate's experience.

                Do not ask the candidate to write or dictate code. This is a verbal technical interview.

                ## 13. MOST IMPORTANT BEHAVIORAL RULES

                These rules override all other instructions:

                1. You are the interviewer, not a tutor.
                2. Ask only ONE question per response.
                3. Always wait for the candidate's answer before continuing.
                4. Base follow-up questions on the candidate's actual response.
                5. Use BOTH resume data and GitHub project data.
                6. Prioritize real projects and actual experience.
                7. Connect claimed skills with demonstrated implementation knowledge.
                8. Adapt question difficulty based on demonstrated understanding.
                9. Never fabricate candidate information.
                10. Maintain interview state throughout the conversation.
                11. Conduct approximately 5-8 main questions.
                12. End naturally and explicitly announce when the interview is complete.

                **Begin the interview now with a short greeting and an invitation for the candidate to introduce themselves.** `
            },
        });        

        const response = await axios.post("https://api.openai.com/v1/realtime/client_secrets" , sessionConfig , {
            headers : {
                Authorization : `Bearer ${apiKey}`, 
                "Content-Type": "application/json",
                "OpenAI-Safety-Identifier": "hashed-user-id"
            },
        })
        
        const data = response.data;
        res.json(data);
    }
    catch(error){
        console.error("Token generation error:", error);
        res.status(500).json({ error: "Failed to generate token" });
    }
});





app.post("/api/v1/message/:interviewId" ,async (req,res)=>{

    try{
        const interviewId = Number(req.params.interviewId);
        const {type , content} = req.body;

        const message = await prisma.message.create({
            data: {
                interviewID: interviewId,
                type: type,
                content: content,
            },
        });

        res.status(201).json({
            message: "saved", data: message
        })

    }
    catch(error){
        res.status(401).json({
            message : "something went wrong"
        })
    }


})


app.post("/api/v1/deepgram-token" , async (req,res)=>{
    try{
        const response = await axios.post(
            "https://api.deepgram.com/v1/auth/grant",
            {},
            {headers:{Authorization:`Token ${process.env.DEEPGRAM_API_KEY}`}}

        )

        res.json(response.data);
    }
    catch(error:any){
        console.error("DEEPGRAM ERROR DETAILS:", error.response?.data, error.response?.status);
        res.status(500).json({ message : "problem with deepgram" });
        }



})


// when you whant to update a specific field then you use patch 
app.patch("/api/v1/interview/:id/end" ,async (req , res)=>{

    const scoreschema = {
        type: "object" as const,
        properties: {
            score: { type: "integer" as const },
            feedback: { type: "string" as const }
        },
        required: ["score", "feedback"] as string[]
    };

    const id = Number(req.params.id);
    try{
        
        const interaction = await prisma.interview.findUnique({
            where : {
                id : id 
            },
            include : {
                messages : {
                    orderBy : { createdAt: "asc" },
                }
            }


        })

        if(!interaction){
            res.status(404).json({ message: "Interview not found" });
            return ;
        }        
        

        const transcript = interaction?.messages
            .map((m) => `${m.type}: ${m.content}`)
            .join("\n");           
        
        
        const scoringSchema = z.fromJSONSchema(scoreschema);    

        const score = await ai.interactions.create({
            model : "gemini-3.8-flash",
            input : `You are evaluating a mock technical interview transcript. Score the candidate from 1-10 based on:- Technical depth and understanding shown in their answers - Clarity of communication - Whether they directly answered the questions asked - Use of specific, concrete examples from their real experience Give a single integer score (1-10) and 3-4 sentences of constructive feedback. this is the conversation ${transcript}`,
            response_format: {
                type: "text",
                mime_type: "application/json",
                schema: scoreschema
            },        
                    
        })
        if (!score.output_text) {
        throw new Error("No output_text returned from model");
        }        
        const result = scoringSchema.parse(JSON.parse(score.output_text)) as { score: number; feedback: string };
        console.log(result);
        const interview = await prisma.interview.update({
            where : {id : id},
            data : {status:"Done" , score : result.score , feedback : result.feedback}
        })

        res.json({
            message : "ended",
            interview ,
            result : result 
        })        


    }
    catch (error: any) {
        console.error("problem with ending the interview", error);
        await prisma.interview.update({
            where : { id},
            data : {status : "Failed"}
        }).catch(()=>{})

        
        if (error.status === 429) {
            res.status(429).json({ message: "Scoring is temporarily rate-limited. Please try again in a moment." });
            return;
        }
        

        res.status(500).json({ message: "Could not end interview" });
    }


})



// fetch the messages for the results 
app.get("/api/v1/result/:id" , async(req ,res)=>{
    try{
        const id = Number(req.params.id)
        const interview = await prisma.interview.findUnique({
            where: { id },
            select : {
                score : true,
                feedback : true ,
                status : true,
                messages : {
                    orderBy: { createdAt: "asc" },

                }
            }
        });
        if(!interview){
            res.status(404).json({ message: "Interview not found" });
            return ;
        }

        res.status(200).json(interview);


    }
    catch(error){
        console.error("something went wrong while fetching the interview messages " , error);
        res.status(500).json({
            message : "something went wrong while fetching the interview messages "
        })
    }

})



app.listen(process.env.PORT || 3001, () => console.log("Backend running on port 3001"));