
import { PDFParse } from "pdf-parse";

export async function getText(file:Buffer):Promise<string>{
    const parse = new PDFParse({data : file})
    const result = await parse.getText();

    return result.text ;

}    