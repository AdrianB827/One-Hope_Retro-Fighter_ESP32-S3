/* One Hope V3 Solo. Millimeters. X across PCB, Y USB to antenna, Z floor to lid.
   Export base or lid at full scale. Assembly also shows the nominal board envelope.
   The LED is referenced to the fixed left PCB guide, independent of board width.
   Measure and edit pcb_w, pcb_l, pin_drop and usb case geometry for a second print. */
part = "assembly"; // [assembly,base,lid,collision]
$fn=48;
pcb_w=31.75; pcb_l=57; pcb_t=1.6; pin_drop=9; top_height=5;
body_w=pcb_w+9.25; body_l=74; body_h=25; wall=2; floor_t=2;
pcb_x=3.5; pcb_y=2.8; seat=12.4; pcb_top=seat+pcb_t;
led_x=8.5; led_y=20;
lid_t=2; side_gap=0.3; lid_z=body_h-2.4; lid_y=0.7;
lid_l=body_l-wall-lid_y-0.3;
rail_z=lid_z-0.3;
opening_x=5; opening_w=body_w-opening_x-4;
eps=0.02;
function left_edge(z)=wall+max(0,z-(lid_z+0.2));
module rect(x,y,z,w,l,h){translate([x,y,z])cube([w,l,h]);}
module rounded(w,l,r){hull() for(x=[r,w-r],y=[r,l-r]) translate([x,y])circle(r=r);}
module xz(points,y,len){translate([0,y+len,0])rotate([90,0,0])linear_extrude(len)polygon(points);}
module rail(){
    // Lower shelf and upper overhang have sloping undersides.
    xz([[1,rail_z-2],[3.75,rail_z],[3.75,lid_z-0.25],[1,lid_z-0.25]],1,body_l-2);
    xz([[1,lid_z],[wall,lid_z+0.2],[left_edge(body_h),body_h],[1,body_h]],1,body_l-2);
}
module shell(){
    difference(){
        linear_extrude(body_h)rounded(body_w,body_l,3);
        rect(wall,wall,floor_t,body_w-2*wall,body_l-2*wall,body_h);
        // Lower sill remains under cable boots. Rails exit above the USB wall.
        rect(opening_x,-1,8.8,opening_w,wall+2,body_h);
        rect(wall,-1,rail_z,body_w-2*wall,wall+2,body_h);
        // Free the lateral flexure along its length. Its bottom prints on the bed. 
        hull(){
            rect(pcb_x+pcb_w-5.1,11,-1,7.6,6,floor_t+2);
            rect(pcb_x+pcb_w-0.4,52,-1,3.4,2,floor_t+2);
        }
    }
}
module strap(){
    difference(){
        hull() for(x=[body_w/2-4,body_w/2+4],y=[body_l-2,body_l+7])
            translate([x,y,0])cylinder(h=5,r=5);
        translate([body_w/2,body_l+6,-1])cylinder(h=7,d=6);
    }
}
module keeper(x,y,dir,len){
    // Chamfer above for insertion and below for support-free printing.
    translate([x,y,0])scale([dir,1,1])
        xz([[-0.7,pcb_top+0.2],[0,pcb_top+0.2],[0.85,pcb_top+1.05],
            [0.85,pcb_top+1.45],[0,pcb_top+2.3],[-0.7,pcb_top+2.3]],0,len);
}
module supports(){
    // Four small underside contact pads, between (inboard of) the pin rows.
    for(x=[pcb_x+7,pcb_x+pcb_w-10],y=[pcb_y+6,pcb_y+pcb_l-10])
        rect(x,y,1.8,2.5,5,seat-1.8);
    for(y=[pcb_y+8,pcb_y+pcb_l-13]){
        rect(1.5,y,1.8,pcb_x-1.5,5,pcb_top+2.3-1.8);
        keeper(pcb_x,y,1,5);
    }
    // Front corner and rear carrier shoulders resist cable insertion and withdrawal.
    rect(2,1.8,1.8,3.1,pcb_y-1.8,pcb_top-1.8);
    for(x=[pcb_x+0.1,pcb_x+pcb_w-5])
        rect(x,pcb_y+pcb_l+1.2,1.8,2.6,2.4,pcb_top-1.8);
    // Side spring: rooted at the antenna end and free towards USB.
    // Lift/remove the PCB by easing the free end outward with the lid off.
    tip=pcb_x+pcb_w-4.1; root=pcb_x+pcb_w+0.6;
    rect(root,54,1.8,1.35,3,pcb_top+2.3-1.8);
    hull(){
        rect(root,54,0,1.35,3,pcb_top+2.3);
        rect(tip,12,0,1.35,5,pcb_top+2.3);
    }
    keeper(tip,12,-1,4);
}
module base(){difference(){
    union(){shell();rail();translate([body_w,0,0])mirror([1,0,0])rail();strap();supports();}
    rect(wall-0.55,6.4,lid_z-0.15,1.25,5.5,1.5);
}}
module lid_stock(){
    a=wall+side_gap;
    b=left_edge(lid_z+lid_t)+side_gap;
    xz([[a,0],[body_w-a,0],[body_w-a,0.2],[body_w-b,lid_t],[b,lid_t],[a,0.2]],0,lid_l);
    // Small ramped catch on the separate integral spring at the USB end.
    translate([0,0,0.1])linear_extrude(0.53)polygon([[a+0.2,5.6],[a-0.55,7.3],[a-0.55,8.6],[a+0.2,10.5]]);
}
module lid_print(){difference(){
    lid_stock();
    rect(wall+side_gap+2.7,-1,-1,0.9,19,4);
    translate([pcb_x+led_x-4,pcb_y+led_y-lid_y-4,-1])linear_extrude(4)rounded(8,8,0.8);
    for(i=[0:4])translate([body_w/2-10+0.18*abs(i-2),lid_l-7-i*3.2,-1])linear_extrude(4)rounded(20-0.36*abs(i-2),1.4,0.7);
    for(i=[0:2])translate([body_w/2-4.5,5+i*2.2,lid_t-0.55])linear_extrude(1)rounded(9,1,0.49);
    for(t=[["ONE HOPE",3.8,41],["RETRO FIGHTER",2.4,35.5]])
        translate([body_w/2,t[2],lid_t-0.55])linear_extrude(1)
            text(t[0],size=t[1],halign="center",valign="center",font="Liberation Sans:style=Bold");
}}
slide=0;
module lid_in_place(){translate([0,lid_y-slide,lid_z])lid_print();}
if(part=="base") base();
else if(part=="lid") translate([-(wall+side_gap-0.55),0,0])lid_print();
else if(part=="travel_check") intersection(){
    base();
    // The full rigid cross-section swept from below the USB end to fully seated.
    a=wall+side_gap; b=left_edge(lid_z+lid_t)+side_gap;
    translate([0,0,lid_z])xz([[a,0],[body_w-a,0],[body_w-a,0.2],[body_w-b,lid_t],[b,lid_t],[a,0.2]],-lid_l,2*lid_l+lid_y);
}
else if(part=="collision") intersection(){base();lid_in_place();}
else {color("#343941")base();color("#515660",0.7)lid_in_place();
    %rect(pcb_x,pcb_y,seat,pcb_w,pcb_l,pcb_t);}
