// 📁/components/RichTextEditor/index.tsx
import { useMemo } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import "./quill-styles.css";

interface RichTextEditorProps {
    value: string;
    onChange: (content: string) => void;
    placeholder?: string;
    readOnly?: boolean;
    height?: string;
    theme?: "snow" | "bubble";
    showToolbar?: boolean;
}

// Configure Quill fonts and sizes (runs once)
const configureQuill = () => {
    if (typeof window !== 'undefined') {
        const Quill = (ReactQuill as any).Quill || (ReactQuill as any).default?.Quill;

        if (Quill) {
            // Register fonts using CLASS attributor
            const Font = Quill.import('formats/font');
            Font.whitelist = ['arial', 'calibri', 'times-new-roman', 'sans-serif', 'serif', 'monospace'];
            Quill.register(Font, true);

            // Register size using CLASS attributor
            const SizeClass = Quill.import('attributors/class/size');
            SizeClass.whitelist = ['10px', '12px', '14px', '16px', '18px', '20px', '24px', '32px'];
            Quill.register(SizeClass, true);

            // Add custom labels for size dropdown
            const Parchment = Quill.import('parchment');
            const SizeStyle = new Parchment.Attributor.Style('size', 'font-size', {
                scope: Parchment.Scope.INLINE,
                whitelist: ['10px', '12px', '14px', '16px', '18px', '20px', '24px', '32px']
            });
            Quill.register(SizeStyle, true);
        }
    }
};

// Run configuration once
if (typeof window !== 'undefined') {
    configureQuill();
}

const RichTextEditor = ({
    value,
    onChange,
    placeholder = "Write your template here...",
    readOnly = false,
    height = "400px",
    theme = "snow",
    showToolbar = true
}: RichTextEditorProps) => {

    const quillFormats = useMemo(() => [
        'header',
        'font',
        'size',
        'bold', 'italic', 'underline', 'strike',
        'color', 'background',
        'script',
        'align',
        'list', 'bullet',
        'indent',
        'link',
        'image',
        'code-block'
    ], []);

    const quillModules = useMemo(
        () => ({
            toolbar: {
                container: showToolbar ? [
                    [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
                    [{ 'font': ['arial', 'calibri', 'times-new-roman', 'sans-serif', 'serif', 'monospace'] }],
                    [{ 'size': ['10px', '12px', '14px', '16px', '18px', '20px', '24px', '32px'] }],
                    ['bold', 'italic', 'underline', 'strike'],
                    [{ 'script': 'sub' }, { 'script': 'super' }],
                    [{ 'color': [] }, { 'background': [] }],
                    [{ 'align': [] }],
                    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                    [{ 'indent': '-1' }, { 'indent': '+1' }],
                    ['link', 'image'],
                    ['code-block'],
                    ['clean']
                ] : false,
                handlers: {}
            },
            clipboard: {
                matchVisual: false,
            }
        }),
        [showToolbar]
    );

    return (
        <div className="rich-text-editor">
            <ReactQuill
                theme={theme}
                value={value}
                onChange={onChange}
                modules={quillModules}
                formats={quillFormats}
                placeholder={placeholder}
                readOnly={readOnly}
                style={{
                    height,
                    marginBottom: readOnly ? '0' : '45px'
                }}
                className={readOnly ? "readonly-quill" : ""}
            />
        </div>
    );
};

export default RichTextEditor;