package com.xupertv.pro;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(XuperUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
