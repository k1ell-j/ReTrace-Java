package com.retrace;
import java.util.*;
/** Minimal JSON reader/writer for the existing ReTrace data format. */
final class Json {
    static Object parse(String text) {
        Parser p=new Parser(text);
        Object value=p.value();
        p.space();
        if(p.pos!=text.length()) throw new IllegalArgumentException("Invalid JSON");
        return value;
    }
    static String write(Object v) {
        if(v==null) return "null";
        if(v instanceof String s) {
            StringBuilder b=new StringBuilder("\"");
            for(char c:s.toCharArray()) {
                switch(c) {
                    case '"' -> b.append("\\\"");
                    case '\\' -> b.append("\\\\");
                    case '\n' -> b.append("\\n");
                    case '\r' -> b.append("\\r");
                    case '\t' -> b.append("\\t");
                    default -> {
                        if(c<32)b.append(String.format("\\u%04x",(int)c));
                        else b.append(c);
                    }
                }
            }
            return b.append('"').toString();
        }
        if(v instanceof Map<?,?> m) {
            StringJoiner j=new StringJoiner(",","{","}");
            m.forEach((k,x)->j.add(write(k.toString())+":"+write(x)));
            return j.toString();
        }
        if(v instanceof Iterable<?> l) {
            StringJoiner j=new StringJoiner(",","[","]");
            l.forEach(x->j.add(write(x)));
            return j.toString();
        }
        return v.toString();
    }
    private static final class Parser {
        final String s;
        int pos;
        Parser(String s) {
            this.s=s;
        }
        void space() {
            while(pos<s.length()&&Character.isWhitespace(s.charAt(pos)))pos++;
        }
        char take() {
            return s.charAt(pos++);
        }
        boolean accept(char c) {
            space();
            if(pos<s.length()&&s.charAt(pos)==c) {
                pos++;
                return true;
            }
            return false;
        }
        void expect(char c) {
            if(!accept(c))throw new IllegalArgumentException("Invalid JSON");
        }
        Object value() {
            space();
            char c=s.charAt(pos);
            if(c=='"')return string();
            if(c=='{') {
                pos++;
                Map<String,Object> m=new LinkedHashMap<>();
                if(accept('}'))return m;
                do {
                    space();
                    String key=string();
                    expect(':');
                    m.put(key,value());
                }
                while(accept(','));
                expect('}');
                return m;
            }
            if(c=='[') {
                pos++;
                List<Object> l=new ArrayList<>();
                if(accept(']'))return l;
                do {
                    l.add(value());
                }
                while(accept(','));
                expect(']');
                return l;
            }
            for(String k:List.of("true","false","null"))if(s.startsWith(k,pos)) {
                pos+=k.length();
                return k.equals("null")?null:Boolean.valueOf(k);
            }
            int start=pos;
            while(pos<s.length()&&"-+0123456789.eE".indexOf(s.charAt(pos))>=0)pos++;
            String n=s.substring(start,pos);
            return n.contains(".")||n.contains("e")||n.contains("E")?Double.valueOf(n):Long.valueOf(n);
        }
        String string() {
            expect('"');
            StringBuilder b=new StringBuilder();
            while(true) {
                char c=take();
                if(c=='"')return b.toString();
                if(c=='\\') {
                    c=take();
                    switch(c) {
                        case 'n'->b.append('\n');
                        case 'r'->b.append('\r');
                        case 't'->b.append('\t');
                        case 'b'->b.append('\b');
                        case 'f'->b.append('\f');
                        case 'u'-> {
                            b.append((char)Integer.parseInt(s.substring(pos,pos+4),16));
                            pos+=4;
                        }
                        default->b.append(c);
                    }
                } else b.append(c);
            }
        }
    }
}
