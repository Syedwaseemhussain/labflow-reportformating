// 📁/components/RichTextEditor/QuillContentView.tsx
interface QuillContentViewProps {
    html: string;
    className?: string;
}

const QuillContentView = ({ html, className = "" }: QuillContentViewProps) => {
    return (
        <div
            className={`ql-editor p-0 ${className}`}
            style={{ fontSize: "inherit" }}
            dangerouslySetInnerHTML={{ __html: html || "<p></p>" }}
        />
    );
};

export default QuillContentView;