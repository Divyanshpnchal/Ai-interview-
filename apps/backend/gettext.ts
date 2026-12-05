
import { PDFParse } from "pdf-parse";

export async function getText(filepath : string):Promise<string>{
    const parse = new PDFParse({url : filepath})
    const result = await parse.getText();

    return result.text ;

}    