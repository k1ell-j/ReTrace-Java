package com.retrace;
import java.util.*;
final class LostItem extends Item {
    LostItem(Map<String,Object> fields) {
        super(fields);
    }
    @Override boolean eligibleForClaim() {
        return false;
    }
}
