# Animation reference (extracted from the design source)

For each screen: every CSS animation it uses (name, duration, easing, delay, repeat) and the keyframes. Times are in seconds. Copy these into `src/theme/` as named keyframes; trigger them by toggling a class or data attribute from the component, never with inline styles.

## A-Audio.dc.html

Uses:
```
gramo-bar 0.9s ease-in-out infinite alternate
gramo-horn 2.4s ease-in-out infinite
gramo-note 4.2s ease-in infinite
gramo-spin 1.8s linear infinite
none
```
Keyframes:
```css
@keyframes gramo-spin{from{stroke-dashoffset:0}to{stroke-dashoffset:-760}}
@keyframes gramo-note{0%{transform:translate(0,0) rotate(0deg);opacity:0}15%{opacity:1}100%{transform:translate(-50px,-85px) rotate(-18deg);opacity:0}}
@keyframes gramo-bar{0%{transform:scaleY(0.35)}100%{transform:scaleY(1)}}
@keyframes gramo-horn{0%,100%{transform:scale(1)}50%{transform:scale(1.015)}}
```

## Adjust.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```

## AfterMidnight.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
```

## Auction-Closed.dc.html

Uses:
```
auc-flash 4.5s ease-out infinite
auc-fleck 4.5s cubic-bezier(.1,.8,.3,1) infinite
auc-float 5s ease-in-out infinite
auc-gavel 4.5s ease-in infinite
auc-pulse 3.2s ease-in-out infinite
auc-ring 4.5s ease-out infinite
auc-shake 4.5s linear infinite
auc-shimmer 6s ease-in-out infinite
auc-stamp 4.5s cubic-bezier(.3,0,.2,1) infinite
curio-float 7s ease-in-out infinite,curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes auc-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes auc-pulse{0%,100%{filter:drop-shadow(0 0 24px rgba(220,40,90,0.45))}50%{filter:drop-shadow(0 0 46px rgba(240,70,120,0.75))}}
@keyframes auc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes auc-stamp{0%,4%{transform:translate(-50%,-50%) rotate(-26deg) scale(2.8);opacity:0;filter:blur(6px)}11%{transform:translate(-50%,-50%) rotate(-12deg) scale(0.9);opacity:1;filter:blur(0)}14%{transform:translate(-50%,-50%) rotate(-12deg) scale(1.06)}17%,88%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:1;filter:blur(0)}96%,100%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:0}}
@keyframes auc-gavel{0%{transform:rotate(42deg);opacity:0}4%{transform:rotate(42deg);opacity:1}10%{transform:rotate(-28deg)}13%{transform:rotate(-15deg)}16%{transform:rotate(-22deg)}20%,85%{transform:rotate(-20deg);opacity:1}94%,100%{transform:rotate(-20deg);opacity:0}}
@keyframes auc-ring{0%,10%{transform:translate(-50%,-50%) scale(0.5);opacity:0}11%{opacity:0.9}34%,100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@keyframes auc-flash{0%,10%{opacity:0}11%{opacity:0.55}24%,100%{opacity:0}}
@keyframes auc-fleck{0%,10%{transform:translate(0,0) scale(0.4);opacity:0}11%{opacity:1}30%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}48%,100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes auc-shake{0%,10%{transform:translate(0,0)}11%{transform:translate(-10px,6px)}12.5%{transform:translate(9px,-5px)}14%{transform:translate(-6px,4px)}15.5%{transform:translate(4px,-2px)}17%,100%{transform:translate(0,0)}}
@keyframes curio-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 12px var(--g))}50%{filter:drop-shadow(0 0 34px var(--g)) drop-shadow(0 0 6px var(--g))}}
```

## Auction-Curios.dc.html

Uses:
```
auc-flash 4.5s ease-out infinite
auc-fleck 4.5s cubic-bezier(.1,.8,.3,1) infinite
auc-float 5s ease-in-out infinite
auc-gavel 4.5s ease-in infinite
auc-pulse 3.2s ease-in-out infinite
auc-ring 4.5s ease-out infinite
auc-shake 4.5s linear infinite
auc-shimmer 6s ease-in-out infinite
auc-stamp 4.5s cubic-bezier(.3,0,.2,1) infinite
curio-float 7s ease-in-out infinite,curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes auc-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes auc-pulse{0%,100%{filter:drop-shadow(0 0 24px rgba(220,40,90,0.45))}50%{filter:drop-shadow(0 0 46px rgba(240,70,120,0.75))}}
@keyframes auc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes auc-stamp{0%,4%{transform:translate(-50%,-50%) rotate(-26deg) scale(2.8);opacity:0;filter:blur(6px)}11%{transform:translate(-50%,-50%) rotate(-12deg) scale(0.9);opacity:1;filter:blur(0)}14%{transform:translate(-50%,-50%) rotate(-12deg) scale(1.06)}17%,88%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:1;filter:blur(0)}96%,100%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:0}}
@keyframes auc-gavel{0%{transform:rotate(42deg);opacity:0}4%{transform:rotate(42deg);opacity:1}10%{transform:rotate(-28deg)}13%{transform:rotate(-15deg)}16%{transform:rotate(-22deg)}20%,85%{transform:rotate(-20deg);opacity:1}94%,100%{transform:rotate(-20deg);opacity:0}}
@keyframes auc-ring{0%,10%{transform:translate(-50%,-50%) scale(0.5);opacity:0}11%{opacity:0.9}34%,100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@keyframes auc-flash{0%,10%{opacity:0}11%{opacity:0.55}24%,100%{opacity:0}}
@keyframes auc-fleck{0%,10%{transform:translate(0,0) scale(0.4);opacity:0}11%{opacity:1}30%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}48%,100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes auc-shake{0%,10%{transform:translate(0,0)}11%{transform:translate(-10px,6px)}12.5%{transform:translate(9px,-5px)}14%{transform:translate(-6px,4px)}15.5%{transform:translate(4px,-2px)}17%,100%{transform:translate(0,0)}}
@keyframes curio-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 12px var(--g))}50%{filter:drop-shadow(0 0 34px var(--g)) drop-shadow(0 0 6px var(--g))}}
```

## Auction-Lot.dc.html

Uses:
```
auc-flash 4.5s ease-out infinite
auc-fleck 4.5s cubic-bezier(.1,.8,.3,1) infinite
auc-float 5s ease-in-out infinite
auc-gavel 4.5s ease-in infinite
auc-pulse 3.2s ease-in-out infinite
auc-ring 4.5s ease-out infinite
auc-shake 4.5s linear infinite
auc-shimmer 6s ease-in-out infinite
auc-stamp 4.5s cubic-bezier(.3,0,.2,1) infinite
curio-float 7s ease-in-out infinite,curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes auc-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes auc-pulse{0%,100%{filter:drop-shadow(0 0 24px rgba(220,40,90,0.45))}50%{filter:drop-shadow(0 0 46px rgba(240,70,120,0.75))}}
@keyframes auc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes auc-stamp{0%,4%{transform:translate(-50%,-50%) rotate(-26deg) scale(2.8);opacity:0;filter:blur(6px)}11%{transform:translate(-50%,-50%) rotate(-12deg) scale(0.9);opacity:1;filter:blur(0)}14%{transform:translate(-50%,-50%) rotate(-12deg) scale(1.06)}17%,88%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:1;filter:blur(0)}96%,100%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:0}}
@keyframes auc-gavel{0%{transform:rotate(42deg);opacity:0}4%{transform:rotate(42deg);opacity:1}10%{transform:rotate(-28deg)}13%{transform:rotate(-15deg)}16%{transform:rotate(-22deg)}20%,85%{transform:rotate(-20deg);opacity:1}94%,100%{transform:rotate(-20deg);opacity:0}}
@keyframes auc-ring{0%,10%{transform:translate(-50%,-50%) scale(0.5);opacity:0}11%{opacity:0.9}34%,100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@keyframes auc-flash{0%,10%{opacity:0}11%{opacity:0.55}24%,100%{opacity:0}}
@keyframes auc-fleck{0%,10%{transform:translate(0,0) scale(0.4);opacity:0}11%{opacity:1}30%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}48%,100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes auc-shake{0%,10%{transform:translate(0,0)}11%{transform:translate(-10px,6px)}12.5%{transform:translate(9px,-5px)}14%{transform:translate(-6px,4px)}15.5%{transform:translate(4px,-2px)}17%,100%{transform:translate(0,0)}}
@keyframes curio-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 12px var(--g))}50%{filter:drop-shadow(0 0 34px var(--g)) drop-shadow(0 0 6px var(--g))}}
```

## Auction-Sold.dc.html

Uses:
```
auc-flash 4.5s ease-out infinite
auc-fleck 4.5s cubic-bezier(.1,.8,.3,1) infinite
auc-float 5s ease-in-out infinite
auc-gavel 4.5s ease-in infinite
auc-pulse 3.2s ease-in-out infinite
auc-ring 4.5s ease-out infinite
auc-shake 4.5s linear infinite
auc-shimmer 6s ease-in-out infinite
auc-stamp 4.5s cubic-bezier(.3,0,.2,1) infinite
curio-float 7s ease-in-out infinite,curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes auc-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes auc-pulse{0%,100%{filter:drop-shadow(0 0 24px rgba(220,40,90,0.45))}50%{filter:drop-shadow(0 0 46px rgba(240,70,120,0.75))}}
@keyframes auc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes auc-stamp{0%,4%{transform:translate(-50%,-50%) rotate(-26deg) scale(2.8);opacity:0;filter:blur(6px)}11%{transform:translate(-50%,-50%) rotate(-12deg) scale(0.9);opacity:1;filter:blur(0)}14%{transform:translate(-50%,-50%) rotate(-12deg) scale(1.06)}17%,88%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:1;filter:blur(0)}96%,100%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:0}}
@keyframes auc-gavel{0%{transform:rotate(42deg);opacity:0}4%{transform:rotate(42deg);opacity:1}10%{transform:rotate(-28deg)}13%{transform:rotate(-15deg)}16%{transform:rotate(-22deg)}20%,85%{transform:rotate(-20deg);opacity:1}94%,100%{transform:rotate(-20deg);opacity:0}}
@keyframes auc-ring{0%,10%{transform:translate(-50%,-50%) scale(0.5);opacity:0}11%{opacity:0.9}34%,100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@keyframes auc-flash{0%,10%{opacity:0}11%{opacity:0.55}24%,100%{opacity:0}}
@keyframes auc-fleck{0%,10%{transform:translate(0,0) scale(0.4);opacity:0}11%{opacity:1}30%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}48%,100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes auc-shake{0%,10%{transform:translate(0,0)}11%{transform:translate(-10px,6px)}12.5%{transform:translate(9px,-5px)}14%{transform:translate(-6px,4px)}15.5%{transform:translate(4px,-2px)}17%,100%{transform:translate(0,0)}}
@keyframes curio-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 12px var(--g))}50%{filter:drop-shadow(0 0 34px var(--g)) drop-shadow(0 0 6px var(--g))}}
```

## Curio-Chain.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-bound 0.8s ease-out 4.7s both
cx-count-a 3.2s steps(1, end) 1.5s both
cx-count-b 3.2s steps(1, end) 1.5s both
cx-link 0.35s ease-out both
cx-new 0.7s cubic-bezier(.3,1.4,.5,1) 4.9s both
cx-pulse 2.4s ease-in-out 2s infinite
cx-settle 0.9s ease-out 4.7s both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-link{0%{opacity:0;transform:scale(0.3)}100%{opacity:1;transform:scale(1)}}
@keyframes cx-pulse{0%,100%{filter:drop-shadow(0 0 8px rgba(70,170,255,0.7))}50%{filter:drop-shadow(0 0 22px rgba(140,210,255,1))}}
@keyframes cx-new{0%{opacity:0;transform:translateY(16px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cx-settle{0%{color:#efcd74;text-shadow:none;transform:scale(1)}40%{color:#ffffff;text-shadow:0 0 40px rgba(170,225,255,1);transform:scale(1.14)}100%{color:#8fd0ff;text-shadow:0 0 24px rgba(70,170,255,0.7);transform:scale(1)}}
@keyframes cx-bound{0%{box-shadow:0 12px 30px rgba(0,0,0,0.6)}100%{box-shadow:0 0 0 3px #8fd0ff,0 0 50px rgba(70,170,255,0.55)}}
@keyframes cx-count-a{0.00%{transform:translateY(0px)}2.27%{transform:translateY(-72px)}4.55%{transform:translateY(-144px)}6.82%{transform:translateY(-216px)}9.09%{transform:translateY(-288px)}11.36%{transform:translateY(-360px)}13.64%{transform:translateY(-432px)}15.91%{transform:translateY(-504px)}18.18%{transform:translateY(-576px)}20.45%{transform:translateY(-648px)}22.73%{transform:translateY(-720px)}25.00%{transform:translateY(-792px)}27.27%{transform:translateY(-864px)}29.55%{transform:translateY(-936px)}31.82%{transform:translateY(-1008px)}34.09%{transform:translateY(-1080px)}36.36%{transform:translateY(-1152px)}38.64%{transform:translateY(-1224px)}40.91%{transform:translateY(-1296px)}43.18%{transform:translateY(-1368px)}45.45%{transform:translateY(-1440px)}47.73%{transform:translateY(-1512px)}50.00%{transform:translateY(-1584px)}52.27%{transform:translateY(-1656px)}54.55%{transform:translateY(-1728px)}56.82%{transform:translateY(-1800px)}59.09%{transform:translateY(-1872px)}61.36%{transform:translateY(-1944px)}63.64%{transform:translateY(-2016px)}65.91%{transform:translateY(-2016px)}68.18%{transform:translateY(-2088px)}70.45%{transform:translateY(-2160px)}72.73%{transform:translateY(-2160px)}75.00%{transform:translateY(-2232px)}77.27%{transform:translateY(-2232px)}79.55%{transform:translateY(-2232px)}81.82%{transform:translateY(-2232px)}84.09%{transform:translateY(-2304px)}86.36%{transform:translateY(-2304px)}88.64%{transform:translateY(-2304px)}90.91%{transform:tran
@keyframes cx-count-b{0.00%{transform:translateY(0px)}2.27%{transform:translateY(-72px)}4.55%{transform:translateY(-144px)}6.82%{transform:translateY(-216px)}9.09%{transform:translateY(-288px)}11.36%{transform:translateY(-360px)}13.64%{transform:translateY(-432px)}15.91%{transform:translateY(-504px)}18.18%{transform:translateY(-576px)}20.45%{transform:translateY(-648px)}22.73%{transform:translateY(-720px)}25.00%{transform:translateY(-792px)}27.27%{transform:translateY(-864px)}29.55%{transform:translateY(-936px)}31.82%{transform:translateY(-1008px)}34.09%{transform:translateY(-1080px)}36.36%{transform:translateY(-1152px)}38.64%{transform:translateY(-1224px)}40.91%{transform:translateY(-1296px)}43.18%{transform:translateY(-1368px)}45.45%{transform:translateY(-1440px)}47.73%{transform:translateY(-1512px)}50.00%{transform:translateY(-1584px)}52.27%{transform:translateY(-1656px)}54.55%{transform:translateY(-1728px)}56.82%{transform:translateY(-1800px)}59.09%{transform:translateY(-1872px)}61.36%{transform:translateY(-1944px)}63.64%{transform:translateY(-2016px)}65.91%{transform:translateY(-2016px)}68.18%{transform:translateY(-2088px)}70.45%{transform:translateY(-2160px)}72.73%{transform:translateY(-2160px)}75.00%{transform:translateY(-2232px)}77.27%{transform:translateY(-2232px)}79.55%{transform:translateY(-2232px)}81.82%{transform:translateY(-2232px)}84.09%{transform:translateY(-2304px)}86.36%{transform:translateY(-2304px)}88.64%{transform:translateY(-2304px)}90.91%{transform:tran
```

## Curio-Chalice.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.5s ease-out 2.6s both
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-drop 0.9s cubic-bezier(.5,0,.9,.5) both
cx-sick 1.2s ease-out 2.2s both
cx-tip 1.2s cubic-bezier(.5,0,.3,1) 0.3s both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-tip{0%{transform:rotate(0)}100%{transform:rotate(40deg) translateX(30px)}}
@keyframes cx-drop{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0.9;transform:translate(var(--dx),var(--dy))}}
@keyframes cx-sick{0%{box-shadow:0 12px 30px rgba(0,0,0,0.6);border-color:#904450}100%{box-shadow:0 0 0 3px #7ec27a,0 0 46px rgba(120,220,120,0.45),inset 0 0 40px rgba(90,170,80,0.28);border-color:#9fe08f}}
```

## Curio-Dance-Complete.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.5s cubic-bezier(.3,1.4,.5,1) both
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-fall linear infinite
cx-miss 0.6s ease-in-out both
cx-now 1.8s ease-in-out infinite
cx-spin 9s linear infinite
cx-still 2.2s ease-out 0.4s both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-fall{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(120px,1160px) rotate(540deg)}}
@keyframes cx-spin{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-12px) rotate(2deg)}}
@keyframes cx-now{0%,100%{box-shadow:0 0 0 3px #e0414e,0 0 18px rgba(230,40,70,0.45)}50%{box-shadow:0 0 0 3px #ff7a88,0 0 36px rgba(255,80,100,0.85)}}
@keyframes cx-miss{0%{opacity:0;transform:translateX(0)}30%{opacity:1;transform:translateX(-10px)}50%{transform:translateX(10px)}70%{transform:translateX(-6px)}100%{opacity:1;transform:translateX(0)}}
@keyframes cx-still{0%{filter:drop-shadow(0 0 50px rgba(230,40,70,0.6)) saturate(1) brightness(1)}100%{filter:drop-shadow(0 0 16px rgba(120,20,30,0.4)) saturate(0.25) brightness(0.7)}}
```

## Curio-Dance-Ended.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.5s cubic-bezier(.3,1.4,.5,1) both
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-fall linear infinite
cx-miss 0.6s ease-in-out both
cx-now 1.8s ease-in-out infinite
cx-spin 9s linear infinite
cx-still 2.2s ease-out 0.4s both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-fall{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(120px,1160px) rotate(540deg)}}
@keyframes cx-spin{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-12px) rotate(2deg)}}
@keyframes cx-now{0%,100%{box-shadow:0 0 0 3px #e0414e,0 0 18px rgba(230,40,70,0.45)}50%{box-shadow:0 0 0 3px #ff7a88,0 0 36px rgba(255,80,100,0.85)}}
@keyframes cx-miss{0%{opacity:0;transform:translateX(0)}30%{opacity:1;transform:translateX(-10px)}50%{transform:translateX(10px)}70%{transform:translateX(-6px)}100%{opacity:1;transform:translateX(0)}}
@keyframes cx-still{0%{filter:drop-shadow(0 0 50px rgba(230,40,70,0.6)) saturate(1) brightness(1)}100%{filter:drop-shadow(0 0 16px rgba(120,20,30,0.4)) saturate(0.25) brightness(0.7)}}
```

## Curio-Dance-Verdict.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.5s cubic-bezier(.3,1.4,.5,1) both
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-fall linear infinite
cx-miss 0.6s ease-in-out both
cx-now 1.8s ease-in-out infinite
cx-spin 9s linear infinite
cx-still 2.2s ease-out 0.4s both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-fall{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(120px,1160px) rotate(540deg)}}
@keyframes cx-spin{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-12px) rotate(2deg)}}
@keyframes cx-now{0%,100%{box-shadow:0 0 0 3px #e0414e,0 0 18px rgba(230,40,70,0.45)}50%{box-shadow:0 0 0 3px #ff7a88,0 0 36px rgba(255,80,100,0.85)}}
@keyframes cx-miss{0%{opacity:0;transform:translateX(0)}30%{opacity:1;transform:translateX(-10px)}50%{transform:translateX(10px)}70%{transform:translateX(-6px)}100%{opacity:1;transform:translateX(0)}}
@keyframes cx-still{0%{filter:drop-shadow(0 0 50px rgba(230,40,70,0.6)) saturate(1) brightness(1)}100%{filter:drop-shadow(0 0 16px rgba(120,20,30,0.4)) saturate(0.25) brightness(0.7)}}
```

## Curio-Dance.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.5s cubic-bezier(.3,1.4,.5,1) both
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-fall linear infinite
cx-miss 0.6s ease-in-out both
cx-now 1.8s ease-in-out infinite
cx-spin 9s linear infinite
cx-still 2.2s ease-out 0.4s both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-fall{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(120px,1160px) rotate(540deg)}}
@keyframes cx-spin{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-12px) rotate(2deg)}}
@keyframes cx-now{0%,100%{box-shadow:0 0 0 3px #e0414e,0 0 18px rgba(230,40,70,0.45)}50%{box-shadow:0 0 0 3px #ff7a88,0 0 36px rgba(255,80,100,0.85)}}
@keyframes cx-miss{0%{opacity:0;transform:translateX(0)}30%{opacity:1;transform:translateX(-10px)}50%{transform:translateX(10px)}70%{transform:translateX(-6px)}100%{opacity:1;transform:translateX(0)}}
@keyframes cx-still{0%{filter:drop-shadow(0 0 50px rgba(230,40,70,0.6)) saturate(1) brightness(1)}100%{filter:drop-shadow(0 0 16px rgba(120,20,30,0.4)) saturate(0.25) brightness(0.7)}}
```

## Curio-Mask.dc.html

Uses:
```
cm-float 7s ease-in-out infinite
cm-rise 0.5s ease-out 2.6s both
cm-rise 0.7s cubic-bezier(.3,1.2,.5,1) both
cm-shimmer 5s ease-in-out infinite
cx-left 1.1s cubic-bezier(.6,0,.2,1) 1.4s both
cx-right 1.1s cubic-bezier(.6,0,.2,1) 1.4s both
cx-turn 1.6s cubic-bezier(.45,0,.2,1) both
none!important
```
Keyframes:
```css
@keyframes cm-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes cm-rise{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cm-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes cx-turn{0%{transform:perspective(900px) rotateY(0) scale(0.7);opacity:0}25%{opacity:1}100%{transform:perspective(900px) rotateY(360deg) scale(1);opacity:1}}
@keyframes cx-left{0%{transform:translate(0,0)}50%{transform:translate(267px,-60px)}100%{transform:translate(534px,0)}}
@keyframes cx-right{0%{transform:translate(0,0)}50%{transform:translate(-267px,60px)}100%{transform:translate(-534px,0)}}
```

## Curio-Use.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
cu-float 7s ease-in-out infinite
cu-in 0.35s cubic-bezier(.3,1.3,.5,1) both
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
@keyframes cu-in{0%{opacity:0;transform:translate(-50%,-46%) scale(0.96)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes cu-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
```

## Curtain.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
cur-beam 6.5s ease-in-out 1 both
cur-card 6.5s ease-in-out 1 both
cur-l 6.5s linear 1 both
cur-r 6.5s linear 1 both
cur-shade 6.5s ease-in-out 1 both
cur-shimmer 4.5s ease-in-out infinite,cur-halo 3s ease-in-out infinite
cur-spot 6.5s ease-in-out 1 both
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
@keyframes cur-l{0.00%{transform:translateX(0.00px) scaleX(1.0000) skewX(0.000deg);filter:brightness(1.000)}46.00%{transform:translateX(-0.00px) scaleX(1.0000) skewX(0.000deg);filter:brightness(1.000)}47.80%{transform:translateX(-0.04px) scaleX(0.9997) skewX(0.116deg);filter:brightness(1.000)}49.60%{transform:translateX(-0.32px) scaleX(0.9975) skewX(0.434deg);filter:brightness(0.999)}51.40%{transform:translateX(-1.03px) scaleX(0.9920) skewX(0.907deg);filter:brightness(0.997)}53.20%{transform:translateX(-2.31px) scaleX(0.9821) skewX(1.496deg);filter:brightness(0.993)}55.00%{transform:translateX(-4.26px) scaleX(0.9670) skewX(2.160deg);filter:brightness(0.988)}56.80%{transform:translateX(-6.95px) scaleX(0.9461) skewX(2.867deg);filter:brightness(0.980)}58.60%{transform:translateX(-10.41px) scaleX(0.9193) skewX(3.584deg);filter:brightness(0.970)}60.40%{transform:translateX(-14.62px) scaleX(0.8867) skewX(4.283deg);filter:brightness(0.957)}62.20%{transform:translateX(-19.57px) scaleX(0.8483) skewX(4.939deg);filter:brightness(0.943)}64.00%{transform:translateX(-25.19px) scaleX(0.8048) skewX(5.531deg);filter:brightness(0.927)}65.80%{transform:translateX(-31.39px) scaleX(0.7567) skewX(6.040deg);filter:brightness(0.908)}67.60%{transform:translateX(-38.09px) scaleX(0.7048) skewX(6.451deg);filter:brightness(0.889)}69.40%{transform:translateX(-45.18px) scaleX(0.6499) skewX(6.753deg);filter:brightness(0.868)}71.20%{transform:translateX(-52.52px) scaleX(0.5930) skewX(6.938deg);filter:brightn
@keyframes cur-r{0.00%{transform:translateX(0.00px) scaleX(1.0000) skewX(-0.000deg);filter:brightness(1.000)}46.00%{transform:translateX(0.00px) scaleX(1.0000) skewX(-0.000deg);filter:brightness(1.000)}47.80%{transform:translateX(0.04px) scaleX(0.9997) skewX(-0.116deg);filter:brightness(1.000)}49.60%{transform:translateX(0.32px) scaleX(0.9975) skewX(-0.434deg);filter:brightness(0.999)}51.40%{transform:translateX(1.03px) scaleX(0.9920) skewX(-0.907deg);filter:brightness(0.997)}53.20%{transform:translateX(2.31px) scaleX(0.9821) skewX(-1.496deg);filter:brightness(0.993)}55.00%{transform:translateX(4.26px) scaleX(0.9670) skewX(-2.160deg);filter:brightness(0.988)}56.80%{transform:translateX(6.95px) scaleX(0.9461) skewX(-2.867deg);filter:brightness(0.980)}58.60%{transform:translateX(10.41px) scaleX(0.9193) skewX(-3.584deg);filter:brightness(0.970)}60.40%{transform:translateX(14.62px) scaleX(0.8867) skewX(-4.283deg);filter:brightness(0.957)}62.20%{transform:translateX(19.57px) scaleX(0.8483) skewX(-4.939deg);filter:brightness(0.943)}64.00%{transform:translateX(25.19px) scaleX(0.8048) skewX(-5.531deg);filter:brightness(0.927)}65.80%{transform:translateX(31.39px) scaleX(0.7567) skewX(-6.040deg);filter:brightness(0.908)}67.60%{transform:translateX(38.09px) scaleX(0.7048) skewX(-6.451deg);filter:brightness(0.889)}69.40%{transform:translateX(45.18px) scaleX(0.6499) skewX(-6.753deg);filter:brightness(0.868)}71.20%{transform:translateX(52.52px) scaleX(0.5930) skewX(-6.938deg);filter:bright
@keyframes cur-spot{0%,46%{opacity:1}70%,100%{opacity:0}}
@keyframes cur-halo{0%,100%{filter:drop-shadow(0 4px 18px rgba(0,0,0,0.8)) drop-shadow(0 0 22px rgba(217,180,94,0.35))}50%{filter:drop-shadow(0 4px 18px rgba(0,0,0,0.8)) drop-shadow(0 0 40px rgba(240,200,110,0.7)) drop-shadow(0 0 8px rgba(255,236,180,0.5))}}
@keyframes cur-card{0%{opacity:0;transform:translate(-50%,-48%) scale(0.97)}10%,38%{opacity:1;transform:translate(-50%,-50%) scale(1)}46%,100%{opacity:0;transform:translate(-50%,-52%) scale(1.03)}}
@keyframes cur-shade{0%,46%{opacity:1}100%{opacity:0}}
@keyframes cur-beam{0%,45%{opacity:0;transform:scaleX(0.3)}57%{opacity:1;transform:scaleX(1.2)}80%,100%{opacity:0;transform:scaleX(4)}}
@keyframes cur-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
```

## Deal-Saturn.dc.html

Uses:
```
hell-base 2.2s ease-in-out infinite alternate
hell-burn 1.6s ease-in-out infinite alternate
hell-float 4s ease-in-out infinite
hell-hot 1.2s ease-in-out infinite alternate
hell-pulse 3s ease-in-out infinite
hell-shimmer 5s ease-in-out infinite,hell-flicker 2.6s ease-in-out infinite
hell-spin 120s linear infinite
hell-spin-rev 80s linear infinite
none
sat-float 5s ease-in-out infinite,sat-glow 3.2s ease-in-out infinite
sat-pulse 3.2s ease-in-out infinite
```
Keyframes:
```css
@keyframes hell-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes hell-flicker{0%,100%{filter:drop-shadow(0 0 18px rgba(255,80,20,0.45)) drop-shadow(0 0 40px rgba(180,10,10,0.5))}40%{filter:drop-shadow(0 0 26px rgba(255,110,30,0.65)) drop-shadow(0 0 56px rgba(200,20,10,0.65))}70%{filter:drop-shadow(0 0 14px rgba(255,70,20,0.4)) drop-shadow(0 0 34px rgba(160,10,10,0.45))}}
@keyframes hell-float{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(2deg)}}
@keyframes hell-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes hell-spin-rev{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}
@keyframes hell-pulse{0%,100%{opacity:0.75}50%{opacity:1}}
@keyframes hell-tongue{0%{transform:scale(1,1) translateX(0) skewX(0deg);opacity:0.9}30%{transform:scale(0.88,1.18) translateX(-7px) skewX(-5deg);opacity:1}60%{transform:scale(1.06,0.86) translateX(6px) skewX(4deg);opacity:0.8}100%{transform:scale(0.94,1.24) translateX(-3px) skewX(-2deg);opacity:1}}
@keyframes hell-base{0%{opacity:0.85}100%{opacity:1}}
@keyframes hell-rise{0%{transform:translate(0,0) scale(1);opacity:0}8%{opacity:1}50%{transform:translate(22px,-420px) scale(0.85)}100%{transform:translate(-14px,-860px) scale(0.4);opacity:0}}
@keyframes hell-rise-b{0%{transform:translate(0,0) scale(1);opacity:0}8%{opacity:1}50%{transform:translate(-26px,-380px) scale(0.85)}100%{transform:translate(18px,-820px) scale(0.4);opacity:0}}
@keyframes hell-hot{0%{filter:drop-shadow(0 0 6px rgba(255,150,40,0.9)) drop-shadow(0 0 14px rgba(255,80,20,0.7))}100%{filter:drop-shadow(0 0 10px rgba(255,190,80,1)) drop-shadow(0 0 22px rgba(255,90,20,0.9))}}
@keyframes hell-burn{0%{box-shadow:0 0 0 2px #ff7a1a,0 0 24px rgba(255,90,20,0.45),0 0 60px rgba(200,20,10,0.35)}100%{box-shadow:0 0 0 2px #ffb04a,0 0 34px rgba(255,120,30,0.65),0 0 80px rgba(220,30,10,0.5)}}
@keyframes sat-float{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-6px) rotate(1.5deg)}}
@keyframes sat-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(230,185,90,0.55))}50%{filter:drop-shadow(0 0 26px rgba(255,190,90,0.9)) drop-shadow(0 0 6px rgba(255,120,60,0.6))}}
@keyframes sat-pulse{0%,100%{box-shadow:0 0 0 4px rgba(232,197,110,0.12), 0 0 30px rgba(230,150,60,0.3)}50%{box-shadow:0 0 0 6px rgba(232,197,110,0.22), 0 0 56px rgba(255,160,60,0.55)}}
```

## Deal.dc.html

Uses:
```
hell-base 2.2s ease-in-out infinite alternate
hell-burn 1.6s ease-in-out infinite alternate
hell-float 4s ease-in-out infinite
hell-hot 1.2s ease-in-out infinite alternate
hell-pulse 3s ease-in-out infinite
hell-shimmer 5s ease-in-out infinite,hell-flicker 2.6s ease-in-out infinite
hell-spin 120s linear infinite
hell-spin-rev 80s linear infinite
none
```
Keyframes:
```css
@keyframes hell-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes hell-flicker{0%,100%{filter:drop-shadow(0 0 18px rgba(255,80,20,0.45)) drop-shadow(0 0 40px rgba(180,10,10,0.5))}40%{filter:drop-shadow(0 0 26px rgba(255,110,30,0.65)) drop-shadow(0 0 56px rgba(200,20,10,0.65))}70%{filter:drop-shadow(0 0 14px rgba(255,70,20,0.4)) drop-shadow(0 0 34px rgba(160,10,10,0.45))}}
@keyframes hell-float{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(2deg)}}
@keyframes hell-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes hell-spin-rev{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}
@keyframes hell-pulse{0%,100%{opacity:0.75}50%{opacity:1}}
@keyframes hell-tongue{0%{transform:scale(1,1) translateX(0) skewX(0deg);opacity:0.9}30%{transform:scale(0.88,1.18) translateX(-7px) skewX(-5deg);opacity:1}60%{transform:scale(1.06,0.86) translateX(6px) skewX(4deg);opacity:0.8}100%{transform:scale(0.94,1.24) translateX(-3px) skewX(-2deg);opacity:1}}
@keyframes hell-base{0%{opacity:0.85}100%{opacity:1}}
@keyframes hell-rise{0%{transform:translate(0,0) scale(1);opacity:0}8%{opacity:1}50%{transform:translate(22px,-420px) scale(0.85)}100%{transform:translate(-14px,-860px) scale(0.4);opacity:0}}
@keyframes hell-rise-b{0%{transform:translate(0,0) scale(1);opacity:0}8%{opacity:1}50%{transform:translate(-26px,-380px) scale(0.85)}100%{transform:translate(18px,-820px) scale(0.4);opacity:0}}
@keyframes hell-hot{0%{filter:drop-shadow(0 0 6px rgba(255,150,40,0.9)) drop-shadow(0 0 14px rgba(255,80,20,0.7))}100%{filter:drop-shadow(0 0 10px rgba(255,190,80,1)) drop-shadow(0 0 22px rgba(255,90,20,0.9))}}
@keyframes hell-burn{0%{box-shadow:0 0 0 2px #ff7a1a,0 0 24px rgba(255,90,20,0.45),0 0 60px rgba(200,20,10,0.35)}100%{box-shadow:0 0 0 2px #ffb04a,0 0 34px rgba(255,120,30,0.65),0 0 80px rgba(220,30,10,0.5)}}
```

## Dessert update (26 Dec): riffle shuffle, deal order, Gala winner

- **Riffle shuffle** (Clue and Jester's hand): 10 face-down cards, 2 passes of 1.2 s (cut to ±56% card width at ±7°, bend to ±12°, drop back interleaved bottom-up over ~0.5 s), then a 6 px tap to square the deck. It starts at 0.3 s and ends at ~3.05 s. Classes `cr-c*` (Clue) and `jr-c*` (Jester). See screens/Dessert-Riffle--steps.jpg.
- **Deal**: every card starts on top of the deck, face down. The deck's top card disappears as each card leaves (`*-take`).
  - Clue: A, C, then B, which lands over the deck.
  - Jester: 1 2 4 5 6 7 9 10, then 3 and 8 in the middle column.
  - Resting transform is none.
- **Reveal**: pips live inside `.rv-face`, so they flip with the card.
- **Winner / Winner-Tie**: the pedestal shows the highest final score (ties share it). The pot winner gets a chip under the pedestal and a "♦ Took the pot" tag in the standings. Per-file keyframe lists below are from the first kit. The new source files are the reference.

### What we built (M9 fix, item 2)

`src/theme/parts/riffle.css` is generated by `design/tools/gen_riffle_css.py`
from the design's own stop percentages, so the shuffle is the design's and not
a re-timing of it. One `<RiffleDeck>` serves both screens.

| | Clue | Jester's hand |
| --- | --- | --- |
| deck | half-size (`data-size="half"`), where card B lands | full size, middle of the grid |
| riffle | `--delay-riffle` 0.3 s, `--duration-riffle` 2.75 s | the same deck, the same timings |
| deal starts | `--delay-deal-clue` 3.2 s | `--delay-deal-hand` 3.25 s |
| per-card gap | `--duration-deal-clue-step` 0.45 s | `--duration-deal-hand-step` 0.45 s |
| flight | `--duration-clue-deal` 0.9 s | `--duration-hand-fly` 0.8 s |
| order | A, C, B | 1 2 4 5 6 7 9 10, then 3 and 8 |
| turn | each card 0.75 s after it lands, 0.8 s | all ten from `--delay-hand-turn` 8.6 s, 0.55 s apart, in list order |
| after | the pot chips drop in once B is down | — |
| Skip covers | `--duration-skip-clue` 5.9 s | `--duration-skip-hand` 14.2 s |

The deal order is a `--deal-wait` per `data-seat`. Nothing in state is
shuffled, so Undo and a replay deal exactly the same way.

Every card rests with `transform: none` and the deck's backs rest invisible,
so all three ways of arriving at a dealt table agree: the animation ending,
`data-deal="done"` (Skip, Undo, the step bar), and `prefers-reduced-motion`.

## Dessert-Bets.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Dessert-Clue.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Dessert-Counts.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Dessert-Jester.dc.html

Uses:
```
dl-fly 0.8s cubic-bezier(.2,.75,.25,1) both
dl-turn 0.8s cubic-bezier(.45,0,.2,1) both
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
sh-gone 0.5s ease-in 6.15s forwards
sh-l 0.95s ease-in-out 2 both
sh-r 0.95s ease-in-out 2 both
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
@keyframes sh-l{0%,100%{transform:translate(0,0) rotate(0)}45%{transform:translate(-170px,-8px) rotate(-8deg)}70%{transform:translate(-30px,-4px) rotate(-2deg)}}
@keyframes sh-r{0%,100%{transform:translate(0,0) rotate(0)}45%{transform:translate(170px,-8px) rotate(8deg)}70%{transform:translate(30px,-4px) rotate(2deg)}}
@keyframes sh-gone{to{opacity:0;transform:scale(0.8)}}
@keyframes dl-fly{0%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(0.96);opacity:0}4%{opacity:1}100%{transform:translate(0,0) rotate(0) scale(1);opacity:1}}
@keyframes dl-turn{0%{transform:rotateY(180deg) scale(1)}50%{transform:rotateY(90deg) scale(1.1)}100%{transform:rotateY(0) scale(1)}}
```

## Dessert-Offer.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Dessert-Ready.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
curio-glow 3.4s ease-in-out infinite
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Dessert-Reveal.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
rv-burst 1.3s ease-out both
rv-fadeout 0.4s ease-out both
rv-lead 0.5s ease-out both
rv-lift 1.9s cubic-bezier(.3,.7,.3,1) both
rv-pop 0.9s cubic-bezier(.3,1.6,.5,1) both
rv-ring 0.9s ease-out both
rv-turn 1.9s cubic-bezier(.45,0,.2,1) both
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
@keyframes rv-lift{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-46px) scale(1.12)}70%{transform:translateY(-10px) scale(1.03)}100%{transform:translateY(0) scale(1)}}
@keyframes rv-turn{0%,20%{transform:rotateY(180deg)}75%,100%{transform:rotateY(0)}}
@keyframes rv-burst{0%{transform:scale(0.6);opacity:0}10%{opacity:1}100%{transform:scale(1.9);opacity:0}}
@keyframes rv-pop{0%{transform:scale(0.2);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes rv-lead{0%{opacity:0;transform:translate(-50%,10px)}100%{opacity:1;transform:translate(-50%,0)}}
@keyframes rv-ring{0%{box-shadow:0 12px 28px rgba(0,0,0,0.45)}100%{box-shadow:0 12px 28px rgba(0,0,0,0.45),0 0 0 4px #e3c06a,0 0 34px rgba(227,192,106,0.6)}}
@keyframes rv-fadeout{0%{opacity:1}100%{opacity:0}}
```

## Dessert-Thanks.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
ty-card 9s ease-out 1 both
ty-in 9s ease-in-out 1 both
ty-l 9s linear 1 both
ty-mote linear infinite
ty-r 9s linear 1 both
ty-rule 9s ease-out 1 both
ty-shimmer 4.5s ease-in-out infinite,ty-halo 3s ease-in-out infinite
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
@keyframes ty-l{0.00%{transform:translateX(-120.00px) scaleX(0.0700) skewX(0.000deg);filter:brightness(0.650)}8.00%{transform:translateX(-120.00px) scaleX(0.0700) skewX(-0.000deg);filter:brightness(0.650)}9.40%{transform:translateX(-119.96px) scaleX(0.0703) skewX(-0.116deg);filter:brightness(0.650)}10.80%{transform:translateX(-119.68px) scaleX(0.0725) skewX(-0.434deg);filter:brightness(0.651)}12.20%{transform:translateX(-118.97px) scaleX(0.0780) skewX(-0.907deg);filter:brightness(0.653)}13.60%{transform:translateX(-117.69px) scaleX(0.0879) skewX(-1.496deg);filter:brightness(0.657)}15.00%{transform:translateX(-115.74px) scaleX(0.1030) skewX(-2.160deg);filter:brightness(0.662)}16.40%{transform:translateX(-113.05px) scaleX(0.1239) skewX(-2.867deg);filter:brightness(0.670)}17.80%{transform:translateX(-109.59px) scaleX(0.1507) skewX(-3.584deg);filter:brightness(0.680)}19.20%{transform:translateX(-105.38px) scaleX(0.1833) skewX(-4.283deg);filter:brightness(0.693)}20.60%{transform:translateX(-100.43px) scaleX(0.2217) skewX(-4.939deg);filter:brightness(0.707)}22.00%{transform:translateX(-94.81px) scaleX(0.2652) skewX(-5.531deg);filter:brightness(0.723)}23.40%{transform:translateX(-88.61px) scaleX(0.3133) skewX(-6.040deg);filter:brightness(0.742)}24.80%{transform:translateX(-81.91px) scaleX(0.3652) skewX(-6.451deg);filter:brightness(0.761)}26.20%{transform:translateX(-74.82px) scaleX(0.4201) skewX(-6.753deg);filter:brightness(0.782)}27.60%{transform:translateX(-67.48px) scaleX(0.4770)
@keyframes ty-r{0.00%{transform:translateX(120.00px) scaleX(0.0700) skewX(-0.000deg);filter:brightness(0.650)}8.00%{transform:translateX(120.00px) scaleX(0.0700) skewX(0.000deg);filter:brightness(0.650)}9.40%{transform:translateX(119.96px) scaleX(0.0703) skewX(0.116deg);filter:brightness(0.650)}10.80%{transform:translateX(119.68px) scaleX(0.0725) skewX(0.434deg);filter:brightness(0.651)}12.20%{transform:translateX(118.97px) scaleX(0.0780) skewX(0.907deg);filter:brightness(0.653)}13.60%{transform:translateX(117.69px) scaleX(0.0879) skewX(1.496deg);filter:brightness(0.657)}15.00%{transform:translateX(115.74px) scaleX(0.1030) skewX(2.160deg);filter:brightness(0.662)}16.40%{transform:translateX(113.05px) scaleX(0.1239) skewX(2.867deg);filter:brightness(0.670)}17.80%{transform:translateX(109.59px) scaleX(0.1507) skewX(3.584deg);filter:brightness(0.680)}19.20%{transform:translateX(105.38px) scaleX(0.1833) skewX(4.283deg);filter:brightness(0.693)}20.60%{transform:translateX(100.43px) scaleX(0.2217) skewX(4.939deg);filter:brightness(0.707)}22.00%{transform:translateX(94.81px) scaleX(0.2652) skewX(5.531deg);filter:brightness(0.723)}23.40%{transform:translateX(88.61px) scaleX(0.3133) skewX(6.040deg);filter:brightness(0.742)}24.80%{transform:translateX(81.91px) scaleX(0.3652) skewX(6.451deg);filter:brightness(0.761)}26.20%{transform:translateX(74.82px) scaleX(0.4201) skewX(6.753deg);filter:brightness(0.782)}27.60%{transform:translateX(67.48px) scaleX(0.4770) skewX(6.938deg);filter:brigh
@keyframes ty-in{0%,50%{opacity:0}62%,100%{opacity:1}}
@keyframes ty-card{0%,55%{opacity:0;transform:translate(-50%,-44%) scale(0.94)}70%,100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes ty-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes ty-halo{0%,100%{filter:drop-shadow(0 4px 18px rgba(0,0,0,0.8)) drop-shadow(0 0 24px rgba(217,180,94,0.35))}50%{filter:drop-shadow(0 4px 18px rgba(0,0,0,0.8)) drop-shadow(0 0 48px rgba(240,200,110,0.75)) drop-shadow(0 0 10px rgba(255,236,180,0.5))}}
@keyframes ty-rule{0%,64%{transform:scaleX(0)}78%,100%{transform:scaleX(1)}}
@keyframes ty-mote{0%{transform:translateY(0);opacity:0}15%{opacity:0.9}100%{transform:translateY(-900px) translateX(40px);opacity:0}}
```

## Dessert-Winner-Tie.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Dessert-Winner.dc.html

Uses:
```
dz-bob 3s ease-in-out infinite
dz-deal 1.05s cubic-bezier(.2,.75,.25,1) both
dz-drop 0.6s cubic-bezier(.3,1.4,.5,1) both
dz-fall linear infinite
dz-flip 0.9s cubic-bezier(.3,.7,.3,1) both
dz-glint 3.6s ease-in-out infinite
dz-hover 4s ease-in-out infinite
dz-potglow 3.4s ease-in-out infinite
dz-shimmer 6s ease-in-out infinite
dz-turn 1.05s cubic-bezier(.4,0,.2,1) both
dz-wiggle 2.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes dz-shimmer{0%{background-position:100% 0}55%,100%{background-position:0% 0}}
@keyframes dz-drop{0%{transform:translateY(-140px) rotate(calc(var(--r) - 90deg));opacity:0}60%{opacity:1}100%{transform:translateY(0) rotate(var(--r));opacity:1}}
@keyframes dz-deal{0%{transform:translate(var(--dx), -760px) rotate(-38deg) scale(0.55);opacity:0}12%{opacity:1}100%{transform:translate(0, 0) rotate(0) scale(1);opacity:1}}
@keyframes dz-turn{0%,45%{transform:rotateY(180deg)}100%{transform:rotateY(0)}}
@keyframes dz-potglow{0%,100%{filter:drop-shadow(0 0 14px rgba(227,192,106,0.35))}50%{filter:drop-shadow(0 0 34px rgba(255,214,120,0.7))}}
@keyframes dz-wiggle{0%,80%,100%{transform:rotate(0) translateY(0)}86%{transform:rotate(-2deg) translateY(-6px)}92%{transform:rotate(2deg) translateY(-6px)}}
@keyframes dz-flip{0%{transform:perspective(900px) rotateY(90deg)}100%{transform:perspective(900px) rotateY(0)}}
@keyframes dz-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:0.9}100%{transform:translateY(1180px) rotate(320deg);opacity:0.9}}
@keyframes dz-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
@keyframes dz-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dz-glint{0%,60%{transform:translateX(-140px) skewX(-20deg);opacity:0}70%{opacity:0.9}85%,100%{transform:translateX(160px) skewX(-20deg);opacity:0}}
```

## Main.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```

## Midnight-A-Audio.dc.html

Uses:
```
gramo-bar 0.9s ease-in-out infinite alternate
gramo-horn 2.4s ease-in-out infinite
gramo-note 4.2s ease-in infinite
gramo-spin 1.8s linear infinite
none
```
Keyframes:
```css
@keyframes gramo-spin{from{stroke-dashoffset:0}to{stroke-dashoffset:-760}}
@keyframes gramo-note{0%{transform:translate(0,0) rotate(0deg);opacity:0}15%{opacity:1}100%{transform:translate(-50px,-85px) rotate(-18deg);opacity:0}}
@keyframes gramo-bar{0%{transform:scaleY(0.35)}100%{transform:scaleY(1)}}
@keyframes gramo-horn{0%,100%{transform:scale(1)}50%{transform:scale(1.015)}}
```

## Midnight-Adjust.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```

## Midnight-Award-Saturn.dc.html

Uses:
```
none
sat-float 5s ease-in-out infinite,sat-glow 3.2s ease-in-out infinite
sat-pulse 3.2s ease-in-out infinite
```
Keyframes:
```css
@keyframes sat-float{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-6px) rotate(1.5deg)}}
@keyframes sat-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(230,185,90,0.55))}50%{filter:drop-shadow(0 0 26px rgba(255,190,90,0.9)) drop-shadow(0 0 6px rgba(255,120,60,0.6))}}
@keyframes sat-pulse{0%,100%{box-shadow:0 0 0 4px rgba(232,197,110,0.12), 0 0 30px rgba(230,150,60,0.3)}50%{box-shadow:0 0 0 6px rgba(232,197,110,0.22), 0 0 56px rgba(255,160,60,0.55)}}
```

## Midnight-OpenSave.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
```

## Midnight-Q-Audio.dc.html

Uses:
```
gramo-bar 0.9s ease-in-out infinite alternate
gramo-horn 2.4s ease-in-out infinite
gramo-note 4.2s ease-in infinite
gramo-spin 1.8s linear infinite
none
```
Keyframes:
```css
@keyframes gramo-spin{from{stroke-dashoffset:0}to{stroke-dashoffset:-760}}
@keyframes gramo-note{0%{transform:translate(0,0) rotate(0deg);opacity:0}15%{opacity:1}100%{transform:translate(-50px,-85px) rotate(-18deg);opacity:0}}
@keyframes gramo-bar{0%{transform:scaleY(0.35)}100%{transform:scaleY(1)}}
@keyframes gramo-horn{0%,100%{transform:scale(1)}50%{transform:scale(1.015)}}
```

## Midnight-Q-Saturn.dc.html

Uses:
```
none
sat-float 5s ease-in-out infinite,sat-glow 3.2s ease-in-out infinite
sat-pulse 3.2s ease-in-out infinite
```
Keyframes:
```css
@keyframes sat-float{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-6px) rotate(1.5deg)}}
@keyframes sat-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(230,185,90,0.55))}50%{filter:drop-shadow(0 0 26px rgba(255,190,90,0.9)) drop-shadow(0 0 6px rgba(255,120,60,0.6))}}
@keyframes sat-pulse{0%,100%{box-shadow:0 0 0 4px rgba(232,197,110,0.12), 0 0 30px rgba(230,150,60,0.3)}50%{box-shadow:0 0 0 6px rgba(232,197,110,0.22), 0 0 56px rgba(255,160,60,0.55)}}
```

## Midnight-Reset.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
```

## Midnight-Resume.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
```

## Midnight-Strikes.dc.html

Uses:
```
auc-flash 4.5s ease-out infinite
auc-fleck 4.5s cubic-bezier(.1,.8,.3,1) infinite
auc-float 5s ease-in-out infinite
auc-gavel 4.5s ease-in infinite
auc-pulse 3.2s ease-in-out infinite
auc-ring 4.5s ease-out infinite
auc-shake 4.5s linear infinite
auc-shimmer 6s ease-in-out infinite
auc-stamp 4.5s cubic-bezier(.3,0,.2,1) infinite
curio-float 7s ease-in-out infinite,curio-glow 3.4s ease-in-out infinite
mn-beam 15s ease-in-out 1 both
mn-blood 15s ease-in-out 1 both
mn-card 15s ease-in-out 1 both
mn-cloud 15s linear 1 both
mn-flash 15s ease-out 1 both
mn-halo-c 15s ease-in-out 1 both
mn-hour 15s linear 1 both
mn-l 15s linear 1 both
mn-minute 15s linear 1 both
mn-mist 15s ease-in-out 1 both
mn-moonrise 15s linear 1 both
mn-night 15s ease-in-out 1 both
mn-r 15s linear 1 both
mn-ring 15s ease-out 1 both
mn-rise 15s cubic-bezier(.2,.7,.2,1) 1 both
mn-shade 15s ease-in-out 1 both
mn-shake 15s linear 1 both
mn-shimmer 3.5s ease-in-out infinite
mn-shimmer 4.5s ease-in-out infinite,mn-halo 3s ease-in-out infinite
mn-spot 15s ease-in-out 1 both
mn-strike 15s ease-out 1 both
mn-twinkle 2.6s ease-in-out infinite
mn-wait 15s ease-in-out 1 both
none
```
Keyframes:
```css
@keyframes auc-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes auc-pulse{0%,100%{filter:drop-shadow(0 0 24px rgba(220,40,90,0.45))}50%{filter:drop-shadow(0 0 46px rgba(240,70,120,0.75))}}
@keyframes auc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes auc-stamp{0%,4%{transform:translate(-50%,-50%) rotate(-26deg) scale(2.8);opacity:0;filter:blur(6px)}11%{transform:translate(-50%,-50%) rotate(-12deg) scale(0.9);opacity:1;filter:blur(0)}14%{transform:translate(-50%,-50%) rotate(-12deg) scale(1.06)}17%,88%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:1;filter:blur(0)}96%,100%{transform:translate(-50%,-50%) rotate(-12deg) scale(1);opacity:0}}
@keyframes auc-gavel{0%{transform:rotate(42deg);opacity:0}4%{transform:rotate(42deg);opacity:1}10%{transform:rotate(-28deg)}13%{transform:rotate(-15deg)}16%{transform:rotate(-22deg)}20%,85%{transform:rotate(-20deg);opacity:1}94%,100%{transform:rotate(-20deg);opacity:0}}
@keyframes auc-ring{0%,10%{transform:translate(-50%,-50%) scale(0.5);opacity:0}11%{opacity:0.9}34%,100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@keyframes auc-flash{0%,10%{opacity:0}11%{opacity:0.55}24%,100%{opacity:0}}
@keyframes auc-fleck{0%,10%{transform:translate(0,0) scale(0.4);opacity:0}11%{opacity:1}30%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}48%,100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes auc-shake{0%,10%{transform:translate(0,0)}11%{transform:translate(-10px,6px)}12.5%{transform:translate(9px,-5px)}14%{transform:translate(-6px,4px)}15.5%{transform:translate(4px,-2px)}17%,100%{transform:translate(0,0)}}
@keyframes curio-float{0%,100%{transform:translate(0,0) rotate(-2deg)}25%{transform:translate(5px,-15px) rotate(0.5deg)}50%{transform:translate(0,-26px) rotate(2.5deg)}75%{transform:translate(-5px,-13px) rotate(0deg)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 12px var(--g))}50%{filter:drop-shadow(0 0 34px var(--g)) drop-shadow(0 0 6px var(--g))}}
@keyframes mn-l{0%{transform:translateX(0px) scaleX(1) skewX(0deg);filter:brightness(1)}80.00%{transform:translateX(-0.00px) scaleX(1.0000) skewX(0.000deg);filter:brightness(1.000)}80.67%{transform:translateX(-0.04px) scaleX(0.9997) skewX(0.116deg);filter:brightness(1.000)}81.33%{transform:translateX(-0.32px) scaleX(0.9975) skewX(0.434deg);filter:brightness(0.999)}82.00%{transform:translateX(-1.03px) scaleX(0.9920) skewX(0.907deg);filter:brightness(0.997)}82.67%{transform:translateX(-2.31px) scaleX(0.9821) skewX(1.496deg);filter:brightness(0.993)}83.33%{transform:translateX(-4.26px) scaleX(0.9670) skewX(2.160deg);filter:brightness(0.988)}84.00%{transform:translateX(-6.95px) scaleX(0.9461) skewX(2.867deg);filter:brightness(0.980)}84.67%{transform:translateX(-10.41px) scaleX(0.9193) skewX(3.584deg);filter:brightness(0.970)}85.33%{transform:translateX(-14.62px) scaleX(0.8867) skewX(4.283deg);filter:brightness(0.957)}86.00%{transform:translateX(-19.57px) scaleX(0.8483) skewX(4.939deg);filter:brightness(0.943)}86.67%{transform:translateX(-25.19px) scaleX(0.8048) skewX(5.531deg);filter:brightness(0.927)}87.33%{transform:translateX(-31.39px) scaleX(0.7567) skewX(6.040deg);filter:brightness(0.908)}88.00%{transform:translateX(-38.09px) scaleX(0.7048) skewX(6.451deg);filter:brightness(0.889)}88.67%{transform:translateX(-45.18px) scaleX(0.6499) skewX(6.753deg);filter:brightness(0.868)}89.33%{transform:translateX(-52.52px) scaleX(0.5930) skewX(6.938deg);filter:brightness(0.847)}90.00%{tr
@keyframes mn-r{0%{transform:translateX(0px) scaleX(1) skewX(0deg);filter:brightness(1)}80.00%{transform:translateX(0.00px) scaleX(1.0000) skewX(-0.000deg);filter:brightness(1.000)}80.67%{transform:translateX(0.04px) scaleX(0.9997) skewX(-0.116deg);filter:brightness(1.000)}81.33%{transform:translateX(0.32px) scaleX(0.9975) skewX(-0.434deg);filter:brightness(0.999)}82.00%{transform:translateX(1.03px) scaleX(0.9920) skewX(-0.907deg);filter:brightness(0.997)}82.67%{transform:translateX(2.31px) scaleX(0.9821) skewX(-1.496deg);filter:brightness(0.993)}83.33%{transform:translateX(4.26px) scaleX(0.9670) skewX(-2.160deg);filter:brightness(0.988)}84.00%{transform:translateX(6.95px) scaleX(0.9461) skewX(-2.867deg);filter:brightness(0.980)}84.67%{transform:translateX(10.41px) scaleX(0.9193) skewX(-3.584deg);filter:brightness(0.970)}85.33%{transform:translateX(14.62px) scaleX(0.8867) skewX(-4.283deg);filter:brightness(0.957)}86.00%{transform:translateX(19.57px) scaleX(0.8483) skewX(-4.939deg);filter:brightness(0.943)}86.67%{transform:translateX(25.19px) scaleX(0.8048) skewX(-5.531deg);filter:brightness(0.927)}87.33%{transform:translateX(31.39px) scaleX(0.7567) skewX(-6.040deg);filter:brightness(0.908)}88.00%{transform:translateX(38.09px) scaleX(0.7048) skewX(-6.451deg);filter:brightness(0.889)}88.67%{transform:translateX(45.18px) scaleX(0.6499) skewX(-6.753deg);filter:brightness(0.868)}89.33%{transform:translateX(52.52px) scaleX(0.5930) skewX(-6.938deg);filter:brightness(0.847)}90.00%{tr
@keyframes mn-spot{0%,80%{opacity:1}92%,100%{opacity:0}}
@keyframes mn-beam{0%,79.5%{opacity:0;transform:scaleX(0.3)}85%{opacity:1;transform:scaleX(1.2)}95%,100%{opacity:0;transform:scaleX(4)}}
@keyframes mn-shade{0%,80%{opacity:1}100%{opacity:0}}
@keyframes mn-card{0%,61%{opacity:0;transform:translate(-50%,-48%) scale(0.97)}66%,75%{opacity:1;transform:translate(-50%,-50%) scale(1)}79%,100%{opacity:0;transform:translate(-50%,-52%) scale(1.03)}}
@keyframes mn-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes mn-halo{0%,100%{filter:drop-shadow(0 4px 18px rgba(0,0,0,0.8)) drop-shadow(0 0 22px rgba(217,180,94,0.35))}50%{filter:drop-shadow(0 4px 18px rgba(0,0,0,0.8)) drop-shadow(0 0 40px rgba(240,200,110,0.7)) drop-shadow(0 0 8px rgba(255,236,180,0.5))}}
@keyframes mn-night{0%{opacity:0}4%,56%{opacity:1}63%,100%{opacity:0}}
@keyframes mn-twinkle{0%,100%{opacity:0.25;transform:scale(0.7)}50%{opacity:1;transform:scale(1.15)}}
@keyframes mn-rise{0%{opacity:0}8%,100%{opacity:1}}
@keyframes mn-moonrise{0%,2%{transform:translateY(780px);animation-timing-function:cubic-bezier(.42,.08,.58,1)}40%,100%{transform:translateY(0)}}
@keyframes mn-mist{0%,30%{opacity:1}42%,100%{opacity:0.35}}
@keyframes mn-halo-c{0%,40%{background:radial-gradient(circle, rgba(255,244,214,0.34) 0%, rgba(255,240,200,0.12) 34%, transparent 62%)}48%,100%{background:radial-gradient(circle, rgba(255,70,60,0.42) 0%, rgba(200,20,30,0.16) 34%, transparent 62%)}}
@keyframes mn-blood{0%,40%{opacity:0}50%,100%{opacity:1}}
@keyframes mn-cloud{0%{transform:translateX(-260px)}100%{transform:translateX(260px)}}
@keyframes mn-minute{0%,8%{transform:rotate(-60deg);animation-timing-function:steps(9,end)}35%{transform:rotate(-6deg);animation-timing-function:cubic-bezier(.5,0,.6,1.6)}40%{transform:rotate(2.5deg);animation-timing-function:ease-out}42%,100%{transform:rotate(0deg)}}
@keyframes mn-hour{0%,8%{transform:rotate(-5deg)}40%,100%{transform:rotate(0deg)}}
@keyframes mn-ring{0%,40%{transform:scale(0.95);opacity:0}40.5%{opacity:0.95}52%,100%{transform:scale(2.3);opacity:0}}
@keyframes mn-flash{0%,40%{opacity:0}40.6%{opacity:1}46%,100%{opacity:0}}
@keyframes mn-shake{0%,40%{transform:translate(0,0)}40.8%{transform:translate(-9px,5px)}41.6%{transform:translate(8px,-4px)}42.4%{transform:translate(-5px,3px)}43.2%{transform:translate(3px,-2px)}44%,100%{transform:translate(0,0)}}
@keyframes mn-strike{0%,41%{opacity:0;transform:translateY(16px)}46%,100%{opacity:1;transform:translateY(0)}}
@keyframes mn-wait{0%,6%{opacity:0}12%,36%{opacity:1}40%,100%{opacity:0}}
```

## Midnight-TeamName.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
curio-glow 3.4s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 0 10px rgba(217, 180, 94, 0.25)) drop-shadow(0 0 28px rgba(160, 30, 40, 0.35))}50%{filter:drop-shadow(0 0 16px rgba(217, 180, 94, 0.45)) drop-shadow(0 0 36px rgba(160, 30, 40, 0.5))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes curio-glow{0%,100%{filter:drop-shadow(0 0 5px var(--g))}50%{filter:drop-shadow(0 0 14px var(--g)) drop-shadow(0 0 3px var(--g))}}
```

## OpenSave.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```

## Opening-Gate.dc.html

Uses:
```
gt-breathe 3.2s ease-in-out infinite
gt-core 0.9s ease-in-out infinite alternate
gt-flicker 2.3s steps(1,end) infinite
gt-pulse 2.6s ease-in-out infinite
gt-shimmer 6s ease-in-out infinite
none!important
```
Keyframes:
```css
@keyframes gt-breathe{0%,100%{opacity:0.75}50%{opacity:1}}
@keyframes gt-flicker{0%{opacity:0.9;transform:scale(1)}13%{opacity:0.78;transform:scale(0.98)}27%{opacity:1;transform:scale(1.02)}41%{opacity:0.85}55%{opacity:0.95;transform:scale(1)}69%{opacity:0.8;transform:scale(0.99)}83%{opacity:1;transform:scale(1.01)}}
@keyframes gt-core{0%{transform:scale(0.92,1) translateY(2px)}100%{transform:scale(1.05,1.12) translateY(-4px)}}
@keyframes gt-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes gt-pulse{0%,100%{box-shadow:0 10px 30px rgba(0,0,0,0.7),0 0 0 rgba(255,200,110,0)}50%{box-shadow:0 10px 30px rgba(0,0,0,0.7),0 0 44px rgba(255,200,110,0.55)}}
```

## Opening-Names.dc.html

Uses:
```
gt-breathe 3.2s ease-in-out infinite
gt-core 0.9s ease-in-out infinite alternate
gt-flicker 2.3s steps(1,end) infinite
gt-pulse 2.6s ease-in-out infinite
gt-shimmer 6s ease-in-out infinite
none!important
```
Keyframes:
```css
@keyframes gt-breathe{0%,100%{opacity:0.75}50%{opacity:1}}
@keyframes gt-flicker{0%{opacity:0.9;transform:scale(1)}13%{opacity:0.78;transform:scale(0.98)}27%{opacity:1;transform:scale(1.02)}41%{opacity:0.85}55%{opacity:0.95;transform:scale(1)}69%{opacity:0.8;transform:scale(0.99)}83%{opacity:1;transform:scale(1.01)}}
@keyframes gt-core{0%{transform:scale(0.92,1) translateY(2px)}100%{transform:scale(1.05,1.12) translateY(-4px)}}
@keyframes gt-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes gt-pulse{0%,100%{box-shadow:0 10px 30px rgba(0,0,0,0.7),0 0 0 rgba(255,200,110,0)}50%{box-shadow:0 10px 30px rgba(0,0,0,0.7),0 0 44px rgba(255,200,110,0.55)}}
```

## Opening-Open.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
gt-board 6.5s ease-out 1 both
gt-breathe 3.2s ease-in-out infinite
gt-core 0.9s ease-in-out infinite alternate
gt-dl 6.5s cubic-bezier(.55,0,.3,1) 1 both
gt-dr 6.5s cubic-bezier(.55,0,.3,1) 1 both
gt-flash 6.5s ease-in-out 1 both
gt-flicker 2.3s steps(1,end) infinite
gt-glow 6.5s ease-in 1 both
gt-greet 6.5s ease-in-out 1 both
gt-pulse 2.6s ease-in-out infinite
gt-push 6.5s cubic-bezier(.6,0,.4,1) 1 both
gt-rays 6.5s ease-in-out 1 both
gt-shimmer 6s ease-in-out infinite
none
none!important
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
@keyframes gt-breathe{0%,100%{opacity:0.75}50%{opacity:1}}
@keyframes gt-flicker{0%{opacity:0.9;transform:scale(1)}13%{opacity:0.78;transform:scale(0.98)}27%{opacity:1;transform:scale(1.02)}41%{opacity:0.85}55%{opacity:0.95;transform:scale(1)}69%{opacity:0.8;transform:scale(0.99)}83%{opacity:1;transform:scale(1.01)}}
@keyframes gt-core{0%{transform:scale(0.92,1) translateY(2px)}100%{transform:scale(1.05,1.12) translateY(-4px)}}
@keyframes gt-shimmer{0%{background-position:100% 0}60%,100%{background-position:0% 0}}
@keyframes gt-pulse{0%,100%{box-shadow:0 10px 30px rgba(0,0,0,0.7),0 0 0 rgba(255,200,110,0)}50%{box-shadow:0 10px 30px rgba(0,0,0,0.7),0 0 44px rgba(255,200,110,0.55)}}
@keyframes gt-dl{0%,12%{transform:rotateY(0)}14%{transform:rotateY(-1.5deg)}16%{transform:rotateY(0)}58%,100%{transform:rotateY(-84deg)}}
@keyframes gt-dr{0%,12%{transform:rotateY(0)}14%{transform:rotateY(1.5deg)}16%{transform:rotateY(0)}58%,100%{transform:rotateY(84deg)}}
@keyframes gt-push{0%,10%{transform:translateX(0);opacity:1}12%{transform:translate(3px,1px)}13%{transform:translate(-3px,-1px)}14%{transform:translate(2px,0)}15%{transform:translate(0)}42%{transform:scale(1);opacity:1}70%{transform:scale(2.7);opacity:1}74%,100%{transform:scale(3);opacity:0}}
@keyframes gt-glow{0%,13%{filter:brightness(0.05)}30%{filter:brightness(0.8)}55%,100%{filter:brightness(1.25)}}
@keyframes gt-rays{0%,20%{opacity:0;transform:rotate(0) scale(0.6)}45%{opacity:1}70%{opacity:1;transform:rotate(14deg) scale(1.4)}82%,100%{opacity:0;transform:rotate(18deg) scale(1.6)}}
@keyframes gt-flash{0%,52%{opacity:0}68%,74%{opacity:1}100%{opacity:0}}
@keyframes gt-board{0%,72%{transform:scale(1.06);filter:brightness(1.6)}100%{transform:scale(1);filter:brightness(1)}}
@keyframes gt-greet{0%,62%{opacity:0;transform:translate(-50%,-46%) scale(0.96)}70%,80%{opacity:1;transform:translate(-50%,-50%) scale(1)}92%,100%{opacity:0;transform:translate(-50%,-54%) scale(1.03)}}
```

## Q-Audio.dc.html

Uses:
```
gramo-bar 0.9s ease-in-out infinite alternate
gramo-horn 2.4s ease-in-out infinite
gramo-note 4.2s ease-in infinite
gramo-spin 1.8s linear infinite
none
```
Keyframes:
```css
@keyframes gramo-spin{from{stroke-dashoffset:0}to{stroke-dashoffset:-760}}
@keyframes gramo-note{0%{transform:translate(0,0) rotate(0deg);opacity:0}15%{opacity:1}100%{transform:translate(-50px,-85px) rotate(-18deg);opacity:0}}
@keyframes gramo-bar{0%{transform:scaleY(0.35)}100%{transform:scaleY(1)}}
@keyframes gramo-horn{0%,100%{transform:scale(1)}50%{transform:scale(1.015)}}
```

## Reset.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```

## Resume.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```

## TeamName.dc.html

Uses:
```
banquet-shimmer 6s ease-in-out infinite,banquet-glow 6s ease-in-out infinite
banquet-twinkle 3s ease-in-out infinite
none
```
Keyframes:
```css
@keyframes banquet-shimmer{0%{background-position:100% 0}55%{background-position:0% 0}100%{background-position:0% 0}}
@keyframes banquet-glow{0%,100%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 14px rgba(201, 161, 74, 0.25))}50%{filter:drop-shadow(0 2px 0 rgba(90, 64, 10, 0.25)) drop-shadow(0 0 22px rgba(201, 161, 74, 0.45))}}
@keyframes banquet-twinkle{0%,100%{opacity:0.55;transform:rotate(45deg) scale(0.85)}50%{opacity:1;transform:rotate(45deg) scale(1.15)}}
```
