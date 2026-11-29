package com.retrace;
import java.security.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
import org.bouncycastle.crypto.generators.SCrypt;
/** Uses the same scrypt settings as Node.js so existing passwords still work. */
final class AuthService {
    private final SecureRandom random=new SecureRandom();
    private final Map<String,Session> sessions=new HashMap<>();
    private record Session(String userId,long expiry) {
    }
    String hash(String password) {
        byte[] salt=new byte[16];
        random.nextBytes(salt);
        String hex=HexFormat.of().formatHex(salt);
        return hex+":"+HexFormat.of().formatHex(derive(password,hex));
    }
    private byte[] derive(String password,String salt) {
        return SCrypt.generate(password.getBytes(StandardCharsets.UTF_8),salt.getBytes(StandardCharsets.UTF_8),16384,8,1,64);
    }
    boolean verify(String password,String hash) {
        try {
            String[] p=hash.split(":");
            return p.length==2&&MessageDigest.isEqual(derive(password,p[0]),HexFormat.of().parseHex(p[1]));
        } catch(IllegalArgumentException e) {
            return false;
        }
    }
    String issue(String userId) {
        byte[] token=new byte[32];
        random.nextBytes(token);
        String t=Base64.getUrlEncoder().withoutPadding().encodeToString(token);
        sessions.put(t,new Session(userId,System.currentTimeMillis()+43200000));
        return t;
    }
    String resolve(String header) {
        if(header==null||!header.startsWith("Bearer "))return null;
        Session s=sessions.get(header.substring(7));
        return s!=null&&s.expiry()>System.currentTimeMillis()?s.userId():null;
    }
}
