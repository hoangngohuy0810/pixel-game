/** Original abstract raider, broken swept-wing silhouette unlike the cargo tug. */
export function drawPirateArtwork(c: CanvasRenderingContext2D, size: number): void {
 c.save();c.scale(size/32,size/32);
 const r=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 r('#180f24',-15,-13,18,26);r('#180f24',-3,-8,16,16);r('#180f24',10,-3,7,6);
 r('#70445f',-13,-12,8,8);r('#70445f',-13,4,8,8);
 r('#ba7180',-12,-12,7,2);r('#ba7180',-12,4,7,2);
 r('#9b536c',-7,-8,10,16);r('#d49d97',-6,-8,8,2);
 r('#44344f',-3,-5,15,10);r('#e2b178',4,-2,10,4);
 r('#f3dfae',10,-1,6,2);r('#e5a78c',-10,-10,2,3);r('#e5a78c',-10,7,2,3);
 r('#281e35',-12,-3,6,6);c.restore();
}
