
import z from "zod";

const schemadesign = z.object({
    gitlink: z.string()
        .url()
        .refine(
            (val) =>
                /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9-]+\/?$/.test(val),
            { message: "Must be a valid GitHub profile URL" }
        ),

    uploadedFile: z.object({
        mimetype: z.enum([
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ]),
        size: z.number().max(5 * 1024 * 1024, {
            message: "File size must be less than 5MB"
        })
    })
});

export default schemadesign;
