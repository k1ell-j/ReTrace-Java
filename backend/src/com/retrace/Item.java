package com.retrace;
import java.util.*;
/** Item subclasses implement different ownership-claim rules. */
abstract class Item {
    private final Map<String,Object> fields;
    Item(Map<String,Object> fields) {
        this.fields=fields;
    }
    protected String status() {
        return String.valueOf(fields.get("status"));
    }
    abstract boolean eligibleForClaim();
    static Item from(Map<String,Object> fields) {
        return "found".equals(fields.get("itemType"))?new FoundItem(fields):new LostItem(fields);
    }
}
