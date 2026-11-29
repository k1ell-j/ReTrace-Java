package com.retrace;
import static com.retrace.Database.object;
import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.*;
import java.util.*;
/** Java HTTP entry point. All API operations execute in Java, not Node.js. */
public final class ReTraceApplication {
    private final Database db;
    private final AuthService auth=new AuthService();
    private final String adminPass=System.getenv().getOrDefault("ADMIN_PASSCODE", "").trim();
    private static final Set<String> PUBLIC=Set.of("Published","Matched","Under Claim","Ready for Pickup","Recovered");
    private static final Set<String> ITEM_STATUSES=Set.of("Pending Review","Published","Matched","Under Claim","Ready for Pickup","Recovered","Rejected","Archived");
    private static final Set<String> CLAIM_STATUSES=Set.of("Pending","Under Verification","Approved","Rejected","Ready for Pickup","Recovered");
    private ReTraceApplication(Database db) {
        this.db=db;
    }
    public static void main(String[] args)throws Exception {
        Path file = Path.of(System.getenv().getOrDefault(
    "DATABASE_PATH",
    System.getProperty("retrace.db", "data/retrace-db.json")
));
        var app=new ReTraceApplication(new Database(file));
        int port=Integer.parseInt(System.getenv().getOrDefault("PORT", System.getenv().getOrDefault("JAVA_PORT","8080")));
      HttpServer server=HttpServer.create(new InetSocketAddress(System.getenv().getOrDefault("HOST","127.0.0.1"),port),0);
        server.createContext("/api",app::handle);
        server.createContext("/", app::serveFrontend);
        server.start();
        System.out.println("ReTrace Java backend: http://127.0.0.1:"+port+"/api");
    }
    private void serveFrontend(HttpExchange exchange) throws IOException {
    Path root = Path.of("dist").toAbsolutePath().normalize();
    Path file = root.resolve(
        exchange.getRequestURI().getPath().substring(1)
    ).normalize();

    if (!file.startsWith(root)) {
        exchange.sendResponseHeaders(403, -1);
        exchange.close();
        return;
    }

    if (!Files.isRegularFile(file)) {
        file = root.resolve("index.html");
    }

    if (!Files.isRegularFile(file)) {
        exchange.sendResponseHeaders(404, -1);
        exchange.close();
        return;
    }

    String type = Files.probeContentType(file);

    if (file.toString().endsWith(".js")) {
        type = "application/javascript";
    } else if (file.toString().endsWith(".css")) {
        type = "text/css";
    }

    exchange.getResponseHeaders().set(
        "Content-Type",
        type != null ? type : "application/octet-stream"
    );

    byte[] content = Files.readAllBytes(file);
    exchange.sendResponseHeaders(200, content.length);

    try (var output = exchange.getResponseBody()) {
        output.write(content);
    }
}
    private record ApiError(int status,String message) {
    }
    private static final class Failure extends RuntimeException {
        final int status;
        Failure(int status,String message) {
            super(message);
            this.status=status;
        }
    }
    private static void check(boolean condition,int code,String message) {
        if(!condition)throw new Failure(code,message);
    }
    private static Map<String,Object> map(Object... values) {
        Map<String,Object> m=new LinkedHashMap<>();
        for(int i=0;i<values.length;i+=2)m.put((String)values[i],values[i+1]);
        return m;
    }
    private static String s(Map<String,Object> m,String k) {
        return m==null||m.get(k)==null?"":String.valueOf(m.get(k));
    }
    private static boolean eq(Map<String,Object> m,String k,String v) {
        return s(m,k).equals(v);
    }
    private static String now() {
        return Instant.now().toString();
    }
    private static String id(String p) {
        return p+"-"+UUID.randomUUID();
    }
    private static String fallback(String a,String b) {
        return a.isBlank()?b:a;
    }
    private static Map<String,Object> clean(Map<String,Object> u) {
        var result=new LinkedHashMap<>(u);
        result.remove("passwordHash");
        return result;
    }
    private static Map<String,Object> publicItem(Map<String,Object> i) {
        var r=new LinkedHashMap<>(i);
        r.remove("confidentialNotes");
        return r;
    }
    private static void copy(Map<String,Object> to,Map<String,Object> from,String... keys) {
        for(String k:keys)if(from.containsKey(k)&&from.get(k) instanceof String text&&!text.isBlank())to.put(k,text.trim());
    }
    private static void required(Map<String,Object> b,String... keys) {
        for(String k:keys)check(!s(b,k).isBlank(),400,"Required field: "+k);
    }
    private static String image(Map<String,Object> b,String key) {
        String v=s(b,key).trim();
        check(v.isEmpty()||(v.startsWith("/src/assets/images/")&&!v.contains(".."))||(v.length()<=4200000&&v.matches("data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+")),400,"Invalid image upload.");
        return v;
    }
    private Map<String,Object> get(String collection,String id) {
        var r=db.find(collection,id);
        check(r!=null,404,"Record not found.");
        return r;
    }
    private List<Map<String,Object>> own(String collection,String key,String userId) {
        return db.filter(collection,r->eq(r,key,userId));
    }
    private static long count(List<Map<String,Object>> l,String k,String v) {
        return l.stream().filter(r->eq(r,k,v)).count();
    }
    private static List<Map<String,Object>> first(List<Map<String,Object>> l,int n) {
        return l.stream().limit(n).toList();
    }
    private void notifyUser(String userId,String title,String message,String type,String itemId) {
        db.list("notifications").addFirst(map("id",id("not"),"userId",userId,"title",title,"message",message,"type",type,"relatedItemId",itemId,"isRead",false,"createdAt",now()));
    }
    private void log(Map<String,Object> actor,String action,String type,String target,String details) {
        db.list("activityLogs").addFirst(map("id",id("log"),"actorId",s(actor,"id"),"actorName",s(actor,"fullName"),"actorRole",s(actor,"role"),"action",action,"targetType",type,"targetId",target,"details",details,"timestamp",now()));
    }
    private Map<String,Object> session(Map<String,Object> u) {
        return map("token",auth.issue(s(u,"id")),"user",clean(u));
    }
    private boolean configured(Map<String,Object> admin) {
        return !adminPass.isEmpty()||!s(admin,"passwordHash").isEmpty();
    }
    private synchronized void handle(HttpExchange ex)throws IOException {
        int status=200;
        Object result;
        String type="application/json; charset=utf-8";
        try {
            String method=ex.getRequestMethod(),path=ex.getRequestURI().getPath();
            byte[] raw=ex.getRequestBody().readNBytes(5*1024*1024+1);
            check(raw.length<=5*1024*1024,413,"Request too large.");
            Map<String,Object> body=raw.length==0?map():object(Json.parse(new String(raw,StandardCharsets.UTF_8)));
            String uid=auth.resolve(ex.getRequestHeaders().getFirst("Authorization"));
            var user=uid==null?null:db.find("users",uid);
            if(user!=null&&!Boolean.TRUE.equals(user.get("isActive")))user=null;
            result=route(method,path,body,user,query(ex.getRequestURI().getRawQuery()));
            if(!method.equals("GET"))db.save();
            if(method.equals("POST")&&Set.of("/api/auth/register","/api/reports","/api/claims").contains(path))status=201;
            if(path.equals("/api/admin/analytics/csv")) {
                type="text/csv; charset=utf-8";
                ex.getResponseHeaders().set("Content-Disposition","attachment; filename=retrace-cics-report.csv");
            }
        } catch(Failure e) {
            status=e.status;
            result=map("error",e.getMessage());
        } catch(IllegalArgumentException|ClassCastException|IndexOutOfBoundsException e) {
            status=400;
            result=map("error","Invalid request data.");
        } catch(Exception e) {
            e.printStackTrace();
            status=500;
            result=map("error","Server error. Check the Java terminal.");
        }
        byte[] bytes=(type.startsWith("text/csv")?String.valueOf(result):Json.write(result)).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type",type);
        ex.getResponseHeaders().set("Cache-Control","no-store");
        ex.sendResponseHeaders(status,bytes.length);
        try(var out=ex.getResponseBody()) {
            out.write(bytes);
        }
    }
    private static Map<String,Object> query(String raw) {
        var q=map();
        if(raw!=null)for(String p:raw.split("&")) {
            String[] v=p.split("=",2);
            q.put(URLDecoder.decode(v[0],StandardCharsets.UTF_8),v.length==2?URLDecoder.decode(v[1],StandardCharsets.UTF_8):"");
        }
        return q;
    }
    private Object route(String method,String path,Map<String,Object> b,Map<String,Object> u,Map<String,Object> q) {
        String route=method+" "+path;
        var admin=db.list("users").stream().filter(r->eq(r,"role","administrator")).findFirst().orElse(null);
        boolean isAdmin=eq(u,"role","administrator");
        String uid=s(u,"id");
        if(path.startsWith("/api/admin/")) {
            check(u!=null,401,"Please log in.");
            check(isAdmin,403,"Administrator privileges required.");
        }
        if(path.startsWith("/api/user/")||Set.of("/api/reports","/api/claims","/api/auth/me","/api/auth/profile","/api/auth/change-password").contains(path))check(u!=null,401,"Please log in.");
        switch(route) {
            case "GET /api/auth/admin-status": return map("needsSetup",!configured(admin),"envPasscodeActive",!adminPass.isEmpty());
            case "POST /api/auth/claim-admin": {
                check(admin!=null,500,"Administrator record missing.");
                check(!configured(admin),409,"Administrator password already configured.");
                check(s(admin,"email").equalsIgnoreCase(s(b,"email").trim()),403,"Pre-authorized administrator email required.");
                passwordCheck(b,"password","confirmPassword");
                admin.put("passwordHash",auth.hash(s(b,"password")));
                log(admin,"Claimed Administrator Access","System",s(admin,"id"),"Initialized administrator password.");
                return session(admin);
            }
            case "POST /api/auth/register": {
                required(b,"fullName","srCode","email","program","yearLevel");
                passwordCheck(b,"password","confirmPassword");
                String email=s(b,"email").trim().toLowerCase(Locale.ROOT),sr=s(b,"srCode").trim();
                check(sr.matches("\\d{2}-\\d{5}"),400,"SR Code must use XX-XXXXX.");
                check(email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+"),400,"Invalid email.");
                check(db.list("users").stream().noneMatch(r->s(r,"email").equalsIgnoreCase(email)||eq(r,"srCode",sr)),409,"Email or SR Code already registered.");
                var student=map("id",id("usr"),"email",email,"srCode",sr,"role","normal_user","isActive",true,"createdAt",now(),"passwordHash",auth.hash(s(b,"password")));
                copy(student,b,"fullName","program","yearLevel");
                db.list("users").add(student);
                notifyUser(s(student,"id"),"Welcome to ReTrace CICS","Your account is active.","report_update",null);
                var out=session(student);
                out.put("message","Registration successful!");
                return out;
            }
            case "POST /api/auth/login": {
                required(b,"identifier","password");
                String role=eq(b,"loginType","administrator")?"administrator":"normal_user",lookup=s(b,"identifier").trim();
                var found=db.list("users").stream().filter(r->eq(r,"role",role)&&(s(r,"email").equalsIgnoreCase(lookup)||(role.equals("normal_user")&&s(r,"srCode").equalsIgnoreCase(lookup)))).findFirst().orElse(null);
                check(found!=null,401,"Invalid credentials.");
                check(Boolean.TRUE.equals(found.get("isActive")),403,"Account deactivated.");
                check(role.equals("administrator")&&!adminPass.isEmpty()?s(b,"password").equals(adminPass):auth.verify(s(b,"password"),s(found,"passwordHash")),401,"Invalid credentials.");
                return session(found);
            }
    case "POST /api/auth/demo-student": {
    throw new Failure(403, "Demo login is disabled.");
}
            case "GET /api/auth/me": return map("user",clean(u));
            case "PATCH /api/auth/profile": copy(u,b,"fullName");
            if(!isAdmin)copy(u,b,"program","yearLevel");
            return map("user",clean(u));
            case "POST /api/auth/change-password": check(!isAdmin||adminPass.isEmpty(),400,"Administrator password managed by environment.");
            passwordCheck(b,"newPassword","confirmNewPassword");
            check(s(u,"passwordHash").isEmpty()||auth.verify(s(b,"currentPassword"),s(u,"passwordHash")),401,"Current password incorrect.");
            u.put("passwordHash",auth.hash(s(b,"newPassword")));
            return map("message","Password updated successfully.");
            case "GET /api/public/overview": return publicOverview();
            case "GET /api/items": return map("items",browse(q,isAdmin));
            case "GET /api/user/dashboard": return dashboard(uid);
            case "POST /api/reports": return submitReport(b,u);
            case "GET /api/user/reports": return map("reports",enrich(own("reports","reporterId",uid),false));
            case "POST /api/claims": return submitClaim(b,u);
            case "GET /api/user/claims": return map("claims",own("claims","claimantId",uid));
            case "GET /api/user/recoveries": return map("recoveries",own("recoveryRecords","recoveredByUserId",uid));
            case "GET /api/user/notifications": return map("notifications",own("notifications","userId",uid));
            case "POST /api/user/notifications/read-all": own("notifications","userId",uid).forEach(n->n.put("isRead",true));
            return map("ok",true);
            case "GET /api/admin/overview": return adminOverview();
            case "GET /api/admin/reports": return map("reports",enrich(db.list("reports"),true));
            case "GET /api/admin/items": return map("items",db.list("items"));
            case "POST /api/admin/items/match": return matchItems(b,u);
            case "GET /api/admin/claims": return map("claims",enrich(db.list("claims"),true));
            case "GET /api/admin/users": return map("users",db.list("users").stream().filter(r->eq(r,"role","normal_user")).map(r-> {
                var x=clean(r);x.put("reportCount",own("reports","reporterId",s(r,"id")).size());x.put("claimCount",own("claims","claimantId",s(r,"id")).size());return x;
            }
            ).toList());
            case "GET /api/admin/analytics": return analytics();
            case "GET /api/admin/analytics/csv": return csv();
            case "GET /api/admin/logs": return map("logs",db.list("activityLogs"));
            case "GET /api/admin/settings": return map("settings",db.settings());
            case "PATCH /api/admin/settings": copy(db.settings(),b,"officeName","officeLocation","officeHours","contactEmail","defaultTurnoverDesk");
            if(b.get("autoMatchEnabled") instanceof Boolean)db.settings().put("autoMatchEnabled",b.get("autoMatchEnabled"));
            log(u,"Updated System Settings","System","settings","Updated office settings.");
            return map("settings",db.settings());
        }
        String[] p=path.split("/");
        if(p.length==4&&path.startsWith("/api/items/")&&method.equals("GET")) {
            var item=get("items",p[3]);
            check(isAdmin||eq(item,"reportedByUserId",uid)||PUBLIC.contains(s(item,"status")),403,"Item pending review.");
            var rec=db.list("recoveryRecords").stream().filter(r->eq(r,"itemId",p[3])).findFirst().orElse(null);
            return map("item",isAdmin?item:publicItem(item),"eligibleForClaim",Item.from(item).eligibleForClaim(),"recoverySummary",rec==null?null:map("recoveredAt",s(rec,"recoveredAt"),"pickupLocation",s(rec,"pickupLocation")));
        }
        if(p.length>=5) {
            String recordId=p[4],action=p.length==6?p[5]:"";
            if(path.startsWith("/api/user/reports/"))return userReport(method,action,recordId,b,u);
            if(path.startsWith("/api/user/claims/")&&method.equals("POST")&&action.equals("confirm-received")) {
                var claim=get("claims",recordId);
                check(eq(claim,"claimantId",uid),403,"Not your claim.");
                check(Set.of("Approved","Ready for Pickup").contains(s(claim,"status")),400,"Claim not approved for pickup.");
                return recover(claim,get("items",s(claim,"itemId")),u,b,false);
            }
            if(path.startsWith("/api/user/notifications/")&&method.equals("POST")&&action.equals("read")) {
                var n=get("notifications",recordId);
                check(eq(n,"userId",uid),403,"Not your notification.");
                n.put("isRead",true);
                return map("notification",n);
            }
            if(path.startsWith("/api/admin/reports/")&&method.equals("POST")&&action.equals("review"))return reviewReport(recordId,b,u);
            if(path.startsWith("/api/admin/items/")&&method.equals("PATCH")&&p.length==5)return updateItem(recordId,b,u);
            if(path.startsWith("/api/admin/claims/")&&method.equals("POST")&&action.equals("review"))return reviewClaim(recordId,b,u);
            if(path.startsWith("/api/admin/users/")&&method.equals("PATCH")&&action.equals("status")) {
                var student=get("users",recordId);
                check(eq(student,"role","normal_user"),403,"Cannot change administrator status.");
                check(b.get("isActive") instanceof Boolean,400,"Invalid status.");
                student.put("isActive",b.get("isActive"));
                log(u,"Updated User Status","User",recordId,"Changed account status.");
                return map("user",clean(student));
            }
        }
        throw new Failure(404,"API route not found.");
    }
    private static void passwordCheck(Map<String,Object> b,String p,String c) {
        check(s(b,p).length()>=8,400,"Password must contain at least 8 characters.");
        check(s(b,p).equals(s(b,c)),400,"Passwords do not match.");
    }
    private List<Map<String,Object>> enrich(List<Map<String,Object>> rows,boolean admin) {
        return rows.stream().map(r-> {
            var x=new LinkedHashMap<>(r);var item=db.find("items",s(r,"itemId"));x.put("item",item==null?null:admin?item:publicItem(item));return (Map<String,Object>)x;
        }
        ).toList();
    }
    private List<Map<String,Object>> browse(Map<String,Object> q,boolean admin) {
        return db.list("items").stream().filter(i-> {
            if(!admin&&!PUBLIC.contains(s(i,"status")))return false;for(String key:List.of("type","category","location","status")) {
                String v=s(q,key);if(!v.isBlank()&&!v.equals("all")&&!eq(i,key.equals("type")?"itemType":key,v))return false;
            }
            String date=s(i,"dateOccurred");if(!s(q,"dateFrom").isBlank()&&date.compareTo(s(q,"dateFrom"))<0)return false;if(!s(q,"dateTo").isBlank()&&date.compareTo(s(q,"dateTo"))>0)return false;String hay=String.join(" ",List.of(s(i,"referenceNumber"),s(i,"title"),s(i,"description"),s(i,"category"),s(i,"location"))).toLowerCase(Locale.ROOT);return hay.contains(s(q,"q").trim().toLowerCase(Locale.ROOT));
        }
        ).sorted((a,b)->(eq(q,"sort","oldest")?1:-1)*s(a,"createdAt").compareTo(s(b,"createdAt"))).map(i->admin?i:publicItem(i)).toList();
    }
    private Object publicOverview() {
        var items=db.list("items");
        var visible=browse(map(),false);
        var rec=db.list("recoveryRecords");
        long denom=items.stream().filter(i->!Set.of("Pending Review","Rejected").contains(s(i,"status"))).count();
        return map("stats",map("totalLost",items.stream().filter(i->eq(i,"itemType","lost")&&!eq(i,"status","Rejected")).count(),"totalFound",items.stream().filter(i->eq(i,"itemType","found")&&!eq(i,"status","Rejected")).count(),"recoveredCount",rec.size(),"recoveryRate",rate(rec.size(),denom),"registeredUsers",count(db.list("users"),"role","normal_user")),"recentLost",first(visible.stream().filter(i->eq(i,"itemType","lost")&&!eq(i,"status","Recovered")).toList(),3),"recentFound",first(visible.stream().filter(i->eq(i,"itemType","found")&&!eq(i,"status","Recovered")).toList(),3),"recoveredItems",first(visible.stream().filter(i->eq(i,"status","Recovered")).toList(),3),"recoveryRecords",first(rec,4).stream().map(r->map("id",s(r,"id"),"itemId",s(r,"itemId"),"itemReferenceNumber",s(r,"itemReferenceNumber"),"itemName",s(r,"itemName"),"category",s(r,"category"),"recoveredAt",s(r,"recoveredAt"),"pickupLocation",s(r,"pickupLocation"),"recoveredByName","Verified owner","recoveredBySrCode","Private")).toList(),"officeSettings",db.settings());
    }
    private static long rate(long a,long b) {
        return b==0?0:Math.round(100.0*a/b);
    }
    private Object dashboard(String uid) {
        var reports=own("reports","reporterId",uid);
        var items=own("items","reportedByUserId",uid);
        var claims=own("claims","claimantId",uid);
        var notes=own("notifications","userId",uid);
        return map("summary",map("myReports",reports.size(),"lostItems",count(items,"itemType","lost"),"foundItems",count(items,"itemType","found"),"pendingClaims",claims.stream().filter(c->Set.of("Pending","Under Verification","Approved","Ready for Pickup").contains(s(c,"status"))).count(),"recoveredItems",count(items,"status","Recovered")+count(claims,"status","Recovered")),"recentReports",first(reports,4),"recentClaims",first(claims,4),"notifications",first(notes,6),"unreadNotifications",notes.stream().filter(n->!Boolean.TRUE.equals(n.get("isRead"))).count());
    }
    private Object submitReport(Map<String,Object> b,Map<String,Object> u) {
        required(b,"itemType","title","category","description","dateOccurred","timeOccurred","location");
        String type=s(b,"itemType");
        check(Set.of("lost","found").contains(type),400,"Invalid item type.");
        if(type.equals("found"))required(b,"turnoverLocation");
        String img=image(b,"imageUrl");
        int seq=((Number)db.data.get("nextRefSeq")).intValue();
        String ref=String.format("CICS-2026-%04d",seq);
        db.data.put("nextRefSeq",seq+1);
        String iid=id("itm"),rid=id("rep"),time=now(),uid=s(u,"id");
        var i=map("id",iid,"referenceNumber",ref,"itemType",type,"imageUrl",img,"status","Pending Review","reportedByUserId",uid,"reportedByName",s(u,"fullName"),"createdAt",time,"updatedAt",time);
        copy(i,b,"title","category","description","dateOccurred","timeOccurred","location","turnoverLocation");
        if(type.equals("lost"))i.put("lastKnownLocation",s(i,"location"));
        var r=map("id",rid,"itemId",iid,"itemReferenceNumber",ref,"itemType",type,"itemName",s(i,"title"),"category",s(i,"category"),"reporterId",uid,"reporterName",s(u,"fullName"),"reporterSrCode",s(u,"srCode"),"status","Pending Review","adminRemarks","","submittedAt",time);
        db.list("items").addFirst(i);
        db.list("reports").addFirst(r);
        notifyUser(uid,"Report Submitted for Review",ref+" is awaiting administrator approval.","report_update",iid);
        log(u,"Submitted "+type+" Report","Report",rid,ref);
        return map("item",publicItem(i),"report",r,"message","Report "+ref+" submitted!");
    }
    private Object userReport(String method,String action,String rid,Map<String,Object> b,Map<String,Object> u) {
        var r=get("reports",rid);
        check(eq(r,"reporterId",s(u,"id")),403,"Not your report.");
        var i=get("items",s(r,"itemId"));
        if(method.equals("PATCH")&&action.isEmpty()) {
            check(eq(r,"status","Pending Review"),403,"Only pending reports can be edited.");
            copy(i,b,"title","category","description","location","dateOccurred","timeOccurred","turnoverLocation");
            r.put("itemName",s(i,"title"));
            r.put("category",s(i,"category"));
            if(eq(i,"itemType","lost"))i.put("lastKnownLocation",s(i,"location"));
            i.put("updatedAt",now());
            return map("report",r,"item",publicItem(i));
        }
        if(method.equals("POST")&&action.equals("cancel")) {
            check(Set.of("Pending Review","Approved").contains(s(r,"status")),403,"Report cannot be cancelled.");
            r.put("status","Cancelled");
            i.put("status","Archived");
            i.put("updatedAt",now());
            return map("report",r);
        }
        throw new Failure(404,"Route not found.");
    }
    private Object submitClaim(Map<String,Object> b,Map<String,Object> u) {
        required(b,"itemId","proofOfOwnership","identifyingDetails");
        var i=get("items",s(b,"itemId"));
        check(Item.from(i).eligibleForClaim(),400,"Item not eligible for claim.");
        check(s(b,"identifyingDetails").trim().length()>=5,400,"Provide at least five characters of identifying detail.");
        String uid=s(u,"id"),iid=s(i,"id");
        check(db.list("claims").stream().noneMatch(c->eq(c,"itemId",iid)&&eq(c,"claimantId",uid)&&!eq(c,"status","Rejected")),409,"You already have an active claim.");
        String img=image(b,"supportingDocUrl");
        var c=map("id",id("clm"),"itemId",iid,"itemReferenceNumber",s(i,"referenceNumber"),"itemName",s(i,"title"),"itemImageUrl",s(i,"imageUrl"),"claimantId",uid,"claimantName",s(u,"fullName"),"claimantSrCode",fallback(s(u,"srCode"),"N/A"),"claimantEmail",s(u,"email"),"supportingDocUrl",img,"explanation",fallback(s(b,"explanation"),"Submitted via quick ownership verification."),"status","Pending","verificationRemarks","","pickupInstructions","","submittedAt",now(),"updatedAt",now());
        copy(c,b,"proofOfOwnership","identifyingDetails");
        db.list("claims").addFirst(c);
        i.put("status","Under Claim");
        i.put("updatedAt",now());
        notifyUser(uid,"Ownership Claim Submitted","Your claim is pending verification.","claim_update",iid);
        log(u,"Submitted Ownership Claim","Claim",s(c,"id"),s(i,"referenceNumber"));
        return map("claim",c,"message","Ownership claim submitted!");
    }
    private Object reviewReport(String rid,Map<String,Object> b,Map<String,Object> u) {
        var r=get("reports",rid);
        var i=get("items",s(r,"itemId"));
        String decision=s(b,"decision"),status=s(b,"itemStatus");
        check(Set.of("Approved","Rejected","Archived").contains(decision),400,"Invalid review decision.");
        check(status.isBlank()||ITEM_STATUSES.contains(status),400,"Invalid item status.");
        r.put("status",decision);
        copy(r,b,"adminRemarks");
        r.put("reviewedAt",now());
        r.put("reviewedBy",s(u,"fullName"));
        copy(i,b,"title","description","storageLocation");
        r.put("itemName",s(i,"title"));
        i.put("status",fallback(status,decision.equals("Approved")?"Published":decision));
        i.put("updatedAt",now());
        notifyUser(s(r,"reporterId"),"Report "+decision,"Your report "+s(r,"itemReferenceNumber")+" is "+decision+". "+s(r,"adminRemarks"),"report_update",s(i,"id"));
        log(u,decision+" Report","Report",rid,s(r,"itemReferenceNumber"));
        return map("report",r,"item",i);
    }
    private Object updateItem(String iid,Map<String,Object> b,Map<String,Object> u) {
        var i=get("items",iid);
        check(s(b,"status").isBlank()||ITEM_STATUSES.contains(s(b,"status")),400,"Invalid item status.");
        copy(i,b,"referenceNumber","status","title","location");
        for(String key:List.of("storageLocation","confidentialNotes"))if(b.containsKey(key))i.put(key,s(b,key).trim());
        for(var r:own("reports","itemId",iid)) {
            r.put("itemReferenceNumber",s(i,"referenceNumber"));
            r.put("itemName",s(i,"title"));
        }
        i.put("updatedAt",now());
        log(u,"Updated Item Record","Item",iid,s(i,"referenceNumber"));
        return map("item",i);
    }
    private Object matchItems(Map<String,Object> b,Map<String,Object> u) {
        var lost=get("items",s(b,"lostItemId"));
        var found=get("items",s(b,"foundItemId"));
        check(eq(lost,"itemType","lost")&&eq(found,"itemType","found"),400,"Select a lost and found item.");
        check(PUBLIC.contains(s(lost,"status"))&&PUBLIC.contains(s(found,"status"))&&!eq(lost,"status","Recovered")&&!eq(found,"status","Recovered"),400,"Items must be active and published.");
        lost.put("matchedItemId",s(found,"id"));
        found.put("matchedItemId",s(lost,"id"));
        for(var i:List.of(lost,found)) {
            i.put("status","Matched");
            i.put("updatedAt",now());
        }
        notifyUser(s(lost,"reportedByUserId"),"Possible Matching Found Item","A found item may match your lost report.","possible_match",s(found,"id"));
        log(u,"Matched Lost & Found Reports","Item",s(found,"id"),s(lost,"referenceNumber")+" / "+s(found,"referenceNumber"));
        return map("lostItem",lost,"foundItem",found);
    }
    private Object reviewClaim(String cid,Map<String,Object> b,Map<String,Object> u) {
        var c=get("claims",cid);
        var i=get("items",s(c,"itemId"));
        String status=s(b,"status");
        check(CLAIM_STATUSES.contains(status),400,"Invalid claim status.");
        check(!eq(i,"status","Recovered")||eq(c,"status","Recovered")&&status.equals("Recovered"),400,"Item already recovered.");
        if(status.equals("Recovered")) {
            check(Set.of("Approved","Ready for Pickup","Recovered").contains(s(c,"status")),400,"Approve claim before release.");
        }
        if(Set.of("Approved","Ready for Pickup","Recovered").contains(status))check(db.list("claims").stream().noneMatch(other->!eq(other,"id",cid)&&eq(other,"itemId",s(i,"id"))&&Set.of("Approved","Ready for Pickup","Recovered").contains(s(other,"status"))),409,"Another claim is already approved.");
        for(String key:List.of("verificationRemarks","pickupInstructions"))if(b.containsKey(key))c.put(key,s(b,key).trim());
        if(status.equals("Recovered"))return recover(c,i,u,b,true);
        c.put("status",status);
        c.put("updatedAt",now());
        i.put("status",switch(status) {
            case "Ready for Pickup"->"Ready for Pickup";case "Rejected"->db.list("claims").stream().anyMatch(o->!eq(o,"id",cid)&&eq(o,"itemId",s(i,"id"))&&!eq(o,"status","Rejected"))?"Under Claim":"Published";default->"Under Claim";
        });
        i.put("updatedAt",now());
        notifyUser(s(c,"claimantId"),"Claim "+status,"Your claim is now "+status+". "+s(c,"pickupInstructions"),status.equals("Ready for Pickup")?"pickup_ready":"claim_update",s(i,"id"));
        log(u,"Updated Claim to "+status,"Claim",cid,s(i,"referenceNumber"));
        return map("claim",c,"item",i,"recoveryRecord",null);
    }
    private Object recover(Map<String,Object> c,Map<String,Object> i,Map<String,Object> u,Map<String,Object> b,boolean admin) {
        String cid=s(c,"id");
        var rec=db.list("recoveryRecords").stream().filter(r->eq(r,"claimId",cid)).findFirst().orElse(null);
        check(!eq(i,"status","Recovered")||rec!=null,400,"Item already recovered.");
        c.put("status","Recovered");
        c.put("updatedAt",now());
        i.put("status","Recovered");
        i.put("storageLocation","Released to Owner");
        i.put("updatedAt",now());
        own("reports","itemId",s(i,"id")).forEach(r->r.put("status","Archived"));
        if(rec==null) {
            rec=map("id",id("rec"),"itemId",s(i,"id"),"itemReferenceNumber",s(i,"referenceNumber"),"itemName",s(i,"title"),"category",s(i,"category"),"claimId",cid,"recoveredByUserId",s(c,"claimantId"),"recoveredByName",admin?fallback(s(b,"recipientName"),s(c,"claimantName")):s(u,"fullName"),"recoveredBySrCode",s(c,"claimantSrCode"),"releasedByAdminId",admin?s(u,"id"):"usr-admin-01","releasedByAdminName",admin?s(u,"fullName"):"CICS Resource Recovery Desk","pickupLocation",fallback(s(c,"pickupInstructions"),s(db.settings(),"officeLocation")),"recoveredAt",now(),"handoverNotes",fallback(s(b,"handoverNotes"),"Confirmed item release."),"idVerified",!Boolean.FALSE.equals(b.get("idVerified")));
            db.list("recoveryRecords").addFirst(rec);
        }
        notifyUser(s(c,"claimantId"),"Item Recovery Confirmed","Your recovery receipt is available.","item_recovered",s(i,"id"));
        log(u,"Confirmed Item Release","Claim",cid,s(i,"referenceNumber"));
        return map("claim",c,"item",admin?i:publicItem(i),"recoveryRecord",rec);
    }
    private Object analytics() {
        var items=db.list("items");
        return map("recoveryRecords",db.list("recoveryRecords"),"totalLost",count(items,"itemType","lost"),"totalFound",count(items,"itemType","found"),"unclaimedFound",items.stream().filter(i->eq(i,"itemType","found")&&!Set.of("Recovered","Rejected","Archived").contains(s(i,"status"))).count(),"recoveredCount",db.list("recoveryRecords").size(),"items",items);
    }
    private List<Map<String,Object>> breakdown(String field) {
        Map<String,Long> counts=new HashMap<>();
        db.list("items").forEach(i->counts.merge(s(i,field),1L,Long::sum));
        return counts.entrySet().stream().sorted(Map.Entry.<String,Long>comparingByValue().reversed()).map(e->map(field,e.getKey(),"count",e.getValue())).toList();
    }
    private Object adminOverview() {
        var items=db.list("items");
        var claims=db.list("claims");
        var rec=db.list("recoveryRecords");
        List<Map<String,Object>> months=new ArrayList<>();
        for(int offset=4;offset>=0;offset--) {
            var month=YearMonth.now().minusMonths(offset);
            String prefix=month.toString();
            months.add(map("month",month.getMonth().getDisplayName(java.time.format.TextStyle.SHORT,Locale.ENGLISH),"lost",items.stream().filter(i->eq(i,"itemType","lost")&&s(i,"dateOccurred").startsWith(prefix)).count(),"found",items.stream().filter(i->eq(i,"itemType","found")&&s(i,"dateOccurred").startsWith(prefix)).count(),"recovered",rec.stream().filter(r->s(r,"recoveredAt").startsWith(prefix)).count()));
        }
        return map("stats",map("totalUsers",count(db.list("users"),"role","normal_user"),"totalLostItems",count(items,"itemType","lost"),"totalFoundItems",count(items,"itemType","found"),"pendingReports",count(db.list("reports"),"status","Pending Review"),"pendingClaims",claims.stream().filter(c->Set.of("Pending","Under Verification").contains(s(c,"status"))).count(),"unclaimedItems",items.stream().filter(i->eq(i,"itemType","found")&&Set.of("Published","Matched","Under Claim").contains(s(i,"status"))).count(),"recoveredItems",rec.size(),"recoveryRate",rate(rec.size(),items.stream().filter(i->!Set.of("Pending Review","Rejected").contains(s(i,"status"))).count())),"monthlySeries",months,"categoryBreakdown",breakdown("category"),"topLocations",first(breakdown("location"),5),"recentLogs",first(db.list("activityLogs"),6));
    }
    private String csv() {
        StringBuilder out=new StringBuilder("Reference Number,Type,Item Name,Category,Location,Date Occurred,Status,Reported By,Storage Location\n");
        for(var i:db.list("items")) {
            var cells=new ArrayList<String>();
            for(String key:List.of("referenceNumber","itemType","title","category","location","dateOccurred","status","reportedByName","storageLocation")) {
                String value=s(i,key);
                if(key.equals("storageLocation"))value=fallback(value,s(i,"turnoverLocation"));
                if(!value.isEmpty()&&"=+-@\t\r".indexOf(value.charAt(0))>=0)value="'"+value;
                cells.add("\""+value.replace("\"","\"\"")+"\"");
            }
            out.append(String.join(",",cells)).append('\n');
        }
        return out.toString();
    }
}
