package com.retrace;
import java.util.*;
final class FoundItem extends Item {
    FoundItem(Map<String,Object> fields) {
        super(fields);
    }
    @Override boolean eligibleForClaim() {
        return Set.of("Published","Matched","Under Claim").contains(status());
    }
}
