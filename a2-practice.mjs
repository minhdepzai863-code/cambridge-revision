// Original, optional practice. Never include these in the Cambridge archive or real paper mode.
const sets={
 '9702':[
 ['12.1','A wheel rotates 90 times per minute. What is its angular speed in rad/s?','1.5|3π|90π|180π','B','90/60 turns each second gives 1.5 × 2π rad/s.'],
 ['12.2','At fixed radius, the speed of a circular orbiting model doubles. Centripetal acceleration is multiplied by','2|8|4|½','C','Centripetal acceleration is v²/r.'],
 ['13.1','Which unit measures gravitational field strength?','N/kg|J/kg|N m²|kg/m','A','Field strength is force per unit mass.'],
 ['13.2','Two masses are moved three times as far apart. The gravitational force becomes','3F|F/3|9F|F/9','D','Force follows the inverse square of separation.'],
 ['13.3','The field strength at distance r from a point mass is 12 N/kg. What is it at 2r?','6 N/kg|3 N/kg|24 N/kg|48 N/kg','B','Doubling the distance divides field strength by four.'],
 ['13.4','With zero potential at infinity, what is the gravitational potential at radius r from a point mass M?','GM/r|GM/r²|−GM/r|−GM/r²','C','The potential is negative because energy is required to escape.']
 ],
 '9709':[
 ['3.1','What is the remainder when x³ − 2x + 5 is divided by x − 2?','5|9|11|17','B','Evaluate the polynomial at 2.'],
 ['3.2','Solve ln(2x) = 3.','3/2|e³|e³/2|2e³','C','Exponentiate both sides to get 2x = e³.'],
 ['3.3','Which expression equals cos 2x for every real x?','1 − 2sin²x|2sin x cos x|2sin²x − 1|1 − cos²x','A','Use cos²x − sin²x and the Pythagorean identity.'],
 ['3.4','Differentiate x ln x for x > 0.','1/x|ln x|x + 1|1 + ln x','D','The product rule gives ln x + x/x.'],
 ['3.5','Which function has derivative 1/(1 + x²)?','arcsin x|arctan x|ln(1 + x²)|tan x','B','The derivative of arctan x is 1/(1 + x²).'],
 ['3.6','For xₙ₊₁ = (xₙ + 8/xₙ)/2 and x₀ = 2, find x₁.','2|4|3|6','C','Substitution gives (2 + 4)/2.']
 ],
 '9231':[
 ['2.1','What is cosh²x − sinh²x?','1|0|−1|cosh 2x','A','This follows from the exponential definitions.'],
 ['2.2','What are the eigenvalues of the matrix with rows (2, 3) and (0, 5)?','3 and 5|0 and 2|2 and 5|2 and 3','C','An upper triangular matrix has its eigenvalues on the diagonal.'],
 ['2.3','Differentiate sinh(3x).','cosh(3x)|3 cosh(3x)|−3 cosh(3x)|3 sinh(3x)','B','Apply the chain rule.'],
 ['2.4','Evaluate the integral of cosh x from 0 to 1.','cosh 1|1|cosh 1 − 1|sinh 1','D','The antiderivative is sinh x and sinh 0 = 0.'],
 ['2.5','Which is a cube root of unity other than 1?','i|(−1 + i√3)/2|−1|(1 + i√3)/2','B','The non-real roots have arguments ±2π/3.'],
 ['2.6','Which solves y″ + 4y = 0 with y(0) = 0 and y′(0) = 2?','sin 2x|cos 2x|2 sin 2x|sinh 2x','A','The sine solution has initial gradient 2.']
 ],
 '9618':[
 ['13.1','Which type defines a fixed list of named constants, such as North, East, South and West?','Pointer|Record|Enumerated type|Set of integers','C','An enumeration specifies all allowed named values.'],
 ['13.2','Which organisation uses a key to calculate a record address directly?','Serial|Random access by hashing|Sequential by date|Sequential by name','B','The hash function maps the key to an address.'],
 ['13.3','With a fixed total bit count, increasing mantissa bits at the expense of exponent bits generally gives','More precision, less range|Less precision, more range|More of both|Less of both','A','The mantissa controls precision and the exponent controls range.'],
 ['14.1','Which protocol provides reliable, ordered delivery of a byte stream?','UDP|IP|ARP|TCP','D','TCP uses sequence numbers and retransmission.'],
 ['14.2','Which method reserves an end-to-end path for a call?','Packet switching|Circuit switching|Broadcasting|Multicasting','B','A circuit is established before transmission.'],
 ['15.1','A processor applies one instruction simultaneously to multiple data elements. Which architecture is this?','SISD|MIMD|SIMD|MISD','C','SIMD means single instruction, multiple data.']
 ],
 '9701':[
 ['23.1','Which change increases the magnitude of lattice energy for ions of fixed charges?','Larger ionic radii|Smaller ionic radii|Higher gas pressure|Greater ion separation','B','Closer oppositely charged ions attract more strongly.'],
 ['23.2','Lattice dissociation requires 760 kJ/mol. Combined hydration releases 780 kJ/mol. What is the enthalpy of solution in kJ/mol?','1540|20|−20|−1540','C','Add the two changes, 760 − 780.'],
 ['23.3','Which change increases the entropy of a pure substance at its transition temperature?','Melting|Freezing|Condensation|Deposition','A','Particles in the liquid have more accessible arrangements.'],
 ['23.4','At 300 K, ΔH = 30 kJ/mol and ΔS = 100 J/(mol K). Find ΔG in kJ/mol.','30|−30|60|0','D','ΔG = 30 − 300 × 0.100.'],
 ['24.1','How much charge passes when a current of 2 A flows for 5 minutes?','10 C|600 C|150 C|300 C','B','Charge is current multiplied by time in seconds.'],
 ['24.2','Standard reduction potentials are +0.34 V and −0.76 V. What is the standard cell potential for spontaneous operation?','−1.10 V|0.42 V|1.10 V|−0.42 V','C','Subtract the lower reduction potential from the higher one.']
 ],
 '9700':[
 ['12.1','Which molecule directly supplies energy for most active transport pumps?','ATP|DNA|Oxygen|Starch','A','ATP hydrolysis drives changes in the pump protein.'],
 ['12.2','Where does the Krebs cycle occur in a mammalian cell?','Cytosol|Nucleus|Mitochondrial matrix|Intermembrane space','C','The cycle takes place in the mitochondrial matrix.'],
 ['13.1','Which molecule supplies the oxygen released during photosynthesis?','Carbon dioxide|Water|Glucose|ATP','B','Photolysis splits water in the light-dependent reactions.'],
 ['13.2','At constant temperature and light, raising carbon dioxide concentration increases photosynthesis. What was limiting the initial rate?','Water only|Temperature only|Light only|Carbon dioxide','D','Increasing the limiting factor increases the rate.'],
 ['14.1','Which hormone promotes water reabsorption in kidney collecting ducts?','ADH|Glucagon|Insulin|Adrenaline','A','ADH increases collecting duct permeability to water.'],
 ['14.2','Which hormone promotes stomatal closure during water stress?','Auxin|Abscisic acid|Gibberellin|Ethene','B','Abscisic acid triggers loss of guard cell turgor.']
 ]
};
export const a2Practice=Object.entries(sets).flatMap(([subject,items])=>items.map(([code,stem,choices,correctOption,answer],i)=>({
 id:'pw-a2-'+subject+'-'+(i+1),source:'paperward',kind:'question',subject,topic:subject+':'+code,level:'A2',max:1,
 title:'Paperward A2 practice · '+subject+' · Q'+(i+1),correctOption,answer,
 prompt:[stem,...choices.split('|').map((choice,j)=>'ABCD'[j]+'. '+choice)].join('\n')
})));
